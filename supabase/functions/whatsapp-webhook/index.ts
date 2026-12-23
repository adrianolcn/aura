import {
  applyInboundToConversation,
  createInboundMessage,
  createServiceClient,
  ensureConversation,
  findMessageByExternalId,
  hasMessageStatus,
  jsonResponse,
  recordMessageStatus,
  registerIntegrationLog,
  resolveClientByPhone,
  resolveProfessionalByWhatsApp,
  resumeIntegrationLog,
  updateIntegrationLog,
  updateLastMessageStatus,
  updateMessageDelivery,
} from '../_shared/communications.ts';
import { captureEdgeError, captureEdgeMessage } from '../_shared/observability.ts';
import {
  getWebhookVerificationResponse,
  isValidWebhookSignature,
  parseWhatsAppWebhookEvents,
} from '../../../packages/core/src/whatsapp.ts';

Deno.serve(async (request) => {
  if (request.method === 'GET') {
    const verification = getWebhookVerificationResponse(
      new URL(request.url).searchParams,
      Deno.env.get('WHATSAPP_WEBHOOK_VERIFY_TOKEN') ?? undefined,
    );

    await captureEdgeMessage('whatsapp-webhook-verification', {
      status: verification.status,
      ok: verification.ok,
    });

    return new Response(verification.body, { status: verification.status });
  }

  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  // A função roda sem JWT e com service role: só a assinatura da Meta prova a origem do evento.
  const appSecret = Deno.env.get('WHATSAPP_APP_SECRET');
  if (!appSecret) {
    const reason = new Error('Missing environment variable: WHATSAPP_APP_SECRET');
    console.error('[aura-whatsapp-webhook]', reason);
    await captureEdgeError(reason, {
      function: 'whatsapp-webhook',
    });
    return jsonResponse({ error: 'Webhook is not configured.' }, 500);
  }

  const rawBody = await request.arrayBuffer();
  if (!(await isValidWebhookSignature(rawBody, request.headers.get('x-hub-signature-256'), appSecret))) {
    return jsonResponse({ error: 'Invalid signature.' }, 401);
  }

  const service = createServiceClient();

  try {
    const payload = JSON.parse(new TextDecoder().decode(rawBody));
    const events = parseWhatsAppWebhookEvents(payload);
    const results: Array<Record<string, unknown>> = [];
    let shouldRetry = false;

    for (const event of events) {
      const professional = await resolveProfessionalByWhatsApp(service, {
        phoneNumberId: event.phoneNumberId,
      });

      if (!professional) {
        results.push({
          eventType: event.eventType,
          externalMessageId: event.externalMessageId,
          status: 'ignored_professional_not_found',
        });
        continue;
      }

      const eventKey =
        event.eventType === 'message'
          ? `webhook:message:${event.externalMessageId}`
          : `webhook:status:${event.externalMessageId}:${event.status}:${event.occurredAt}`;

      const log = await registerIntegrationLog(service, {
        professionalId: professional.id,
        direction: event.eventType === 'message' ? 'inbound' : 'system',
        logType: event.eventType === 'message' ? 'webhook' : 'status',
        eventKey,
        status: 'received',
        payload:
          event.rawPayload && typeof event.rawPayload === 'object' && !Array.isArray(event.rawPayload)
            ? (event.rawPayload as Record<string, string | number | boolean | null | object>)
            : {},
      });

      const resumed = log.row ? null : await resumeIntegrationLog(service, eventKey);
      const logRow = log.row ?? resumed?.row;

      if (!logRow) {
        const inProgress = resumed?.state === 'in_progress';
        shouldRetry ||= inProgress;
        results.push({
          eventType: event.eventType,
          externalMessageId: event.externalMessageId,
          status: inProgress ? 'in_progress' : 'duplicate_skipped',
        });
        continue;
      }

      const logId = String((logRow as Record<string, unknown>).id);

      try {
        if (event.eventType === 'message') {
          const client = await resolveClientByPhone(
            service,
            professional.id,
            event.fromPhone,
          );

          if (!client) {
            await updateIntegrationLog(service, logId, {
              status: 'failed',
              errorMessage: 'Client not found for inbound phone.',
            });
            results.push({
              eventType: event.eventType,
              externalMessageId: event.externalMessageId,
              status: 'client_not_found',
            });
            continue;
          }

          const conversation = await ensureConversation(service, {
            professionalId: professional.id,
            clientId: client.id,
            clientPhone: client.phone,
            externalThreadId: event.externalThreadId,
          });

          // Na retomada, a mensagem pode já ter sido gravada antes da falha.
          const saved = resumed
            ? await findMessageByExternalId(service, professional.id, event.externalMessageId)
            : null;
          const message = saved ?? await createInboundMessage(service, {
            professionalId: professional.id,
            clientId: client.id,
            conversationId: conversation.id,
            body: event.body,
            externalMessageId: event.externalMessageId,
            contactName: event.contactName,
            occurredAt: event.receivedAt,
            rawPayload:
              event.rawPayload && typeof event.rawPayload === 'object' && !Array.isArray(event.rawPayload)
                ? (event.rawPayload as Record<string, string | number | boolean | null | object>)
                : {},
          });

          await applyInboundToConversation(service, conversation, {
            externalThreadId: event.externalThreadId,
            receivedAt: event.receivedAt,
            body: event.body,
          });

          await updateIntegrationLog(service, logId, {
            status: 'processed',
            clientId: client.id,
            conversationId: conversation.id,
            messageId: message.id,
            response: {
              persisted: true,
            },
          });

          results.push({
            eventType: event.eventType,
            externalMessageId: event.externalMessageId,
            status: 'processed',
            clientId: client.id,
            conversationId: conversation.id,
            messageId: message.id,
          });
          continue;
        }

        const messageRow = await findMessageByExternalId(service, professional.id, event.externalMessageId);

        if (!messageRow) {
          await updateIntegrationLog(service, logId, {
            status: 'skipped',
            errorMessage: 'Message not found for status update.',
          });
          results.push({
            eventType: event.eventType,
            externalMessageId: event.externalMessageId,
            status: 'message_not_found',
          });
          continue;
        }

        const updatedMessage = await updateMessageDelivery(service, {
          messageId: String(messageRow.id),
          currentStatus: String(messageRow.status),
          status: event.status,
          occurredAt: event.occurredAt,
          errorMessage: event.errorMessage,
        });

        const alreadyRecorded =
          resumed !== null &&
          (await hasMessageStatus(service, {
            messageId: messageRow.id,
            status: event.status,
            occurredAt: event.occurredAt,
          }));

        if (!alreadyRecorded) {
          await recordMessageStatus(service, {
            professionalId: professional.id,
            clientId: String(messageRow.client_id),
            conversationId: String(messageRow.conversation_id),
            messageId: String(messageRow.id),
            externalMessageId: event.externalMessageId,
            status: event.status,
            occurredAt: event.occurredAt,
            payload:
              event.rawPayload && typeof event.rawPayload === 'object' && !Array.isArray(event.rawPayload)
                ? (event.rawPayload as Record<string, string | number | boolean | null | object>)
                : {},
          });
        }

        await updateLastMessageStatus(service, {
          conversationId: String(messageRow.conversation_id),
          messageId: String(messageRow.id),
          status: updatedMessage.status,
        });

        await updateIntegrationLog(service, logId, {
          status: 'processed',
          clientId: String(messageRow.client_id),
          conversationId: String(messageRow.conversation_id),
          messageId: updatedMessage.id,
          response: {
            messageStatus: event.status,
          },
        });

        results.push({
          eventType: event.eventType,
          externalMessageId: event.externalMessageId,
          status: 'processed',
          messageStatus: event.status,
        });
      } catch (reason) {
        shouldRetry = true;
        console.error('[aura-whatsapp-webhook]', reason);
        await updateIntegrationLog(service, logId, {
          status: 'failed',
          errorMessage: reason instanceof Error ? reason.message : String(reason),
        });
        results.push({
          eventType: event.eventType,
          externalMessageId: event.externalMessageId,
          status: 'failed',
          error: reason instanceof Error ? reason.message : String(reason),
        });
      }
    }

    // Fora de 2xx a Meta reenvia o lote; os eventos já processados são ignorados pela chave.
    return jsonResponse(
      {
        processed: results,
        count: results.length,
      },
      shouldRetry ? 500 : 200,
    );
  } catch (reason) {
    console.error('[aura-whatsapp-webhook]', reason);
    await captureEdgeError(reason, {
      function: 'whatsapp-webhook',
    });
    return jsonResponse(
      {
        error: reason instanceof Error ? reason.message : 'Unexpected webhook error.',
      },
      400,
    );
  }
});
