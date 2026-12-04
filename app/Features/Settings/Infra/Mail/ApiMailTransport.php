<?php

declare(strict_types=1);

namespace App\Features\Settings\Infra\Mail;

use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Symfony\Component\Mailer\Envelope;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\MessageConverter;
use Throwable;

/**
 * The mail transport for Notisend's single-message REST API: a single bearer
 * token + the full message endpoint.
 *
 * The message is serialized into Notisend's JSON payload
 * `{from_email, from_name, to, subject, html, text}` and POSTed to the
 * configured `endpoint` with an `Authorization: Bearer {token}` header. A
 * provider error body (`errors[].detail`) is included in the resulting
 * `TransportException`; any non-2xx response or connection error fails the
 * send like any other transport would.
 *
 * Registered via `Mail::extend('api', ...)` in
 * `SettingsMailConfigProvider::boot()`; the mailer config array
 * (`config('mail.mailers.api')`) supplies the endpoint and the token.
 */
final class ApiMailTransport extends AbstractTransport
{
    public function __construct(
        private readonly array $config,
    ) {
        parent::__construct();
    }

    protected function doSend(SentMessage $message): void
    {
        $email = MessageConverter::toEmail($message->getOriginalMessage());
        $envelope = $message->getEnvelope();

        try {
            Http::withToken($this->config['token'] ?? '')
                ->acceptJson()
                ->asJson()
                ->post($this->endpoint(), $this->payload($email, $envelope))
                ->throw();
        } catch (RequestException $exception) {
            throw new TransportException(
                'Mail API rejected the message: '.$this->failureReason($exception),
                $exception->getCode(),
                $exception,
            );
        } catch (TransportException $exception) {
            throw $exception;
        } catch (Throwable $exception) {
            throw new TransportException(
                sprintf('Request to the mail API failed: %s.', $exception->getMessage()),
                is_int($exception->getCode()) ? $exception->getCode() : 0,
                $exception,
            );
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Email $email, Envelope $envelope): array
    {
        $sender = $envelope->getSender();

        return [
            'from_email' => $sender->getAddress(),
            'from_name' => $sender->getName(),
            'to' => $this->recipientList($email, $envelope),
            'subject' => $email->getSubject(),
            'html' => $email->getHtmlBody(),
            'text' => $email->getTextBody(),
        ];
    }

    private function recipientList(Email $email, Envelope $envelope): string
    {
        $addresses = array_map(
            static fn (Address $address): string => $address->getAddress(),
            $this->getRecipients($email, $envelope),
        );

        return implode(', ', $addresses);
    }

    private function failureReason(RequestException $exception): string
    {
        $detail = $exception->response->json('errors.0.detail');

        if (is_string($detail) && $detail !== '') {
            return mb_substr($detail, 0, 300);
        }

        return $exception->getMessage();
    }

    private function endpoint(): string
    {
        return (string) ($this->config['endpoint'] ?? '');
    }

    /**
     * @return Address[]
     */
    private function getRecipients(Email $email, Envelope $envelope): array
    {
        return array_filter(
            $envelope->getRecipients(),
            static fn (Address $address): bool => ! in_array($address, array_merge($email->getCc(), $email->getBcc()), true),
        );
    }

    public function __toString(): string
    {
        return 'api';
    }
}
