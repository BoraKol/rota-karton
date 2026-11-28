export class HttpApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly field?: string;

  constructor(
    status: number,
    message: string,
    options?: { code?: string; field?: string },
  ) {
    super(message);
    this.name = 'HttpApiError';
    this.status = status;
    this.code = options?.code;
    this.field = options?.field;
  }
}

export function mapUpstreamAiError(error: unknown): HttpApiError {
  if (error instanceof HttpApiError) {
    return error;
  }

  const raw = error instanceof Error ? error.message : String(error);

  if (raw === 'GEMINI_API_KEY_MISSING') {
    return new HttpApiError(
      503,
      'Gemini API anahtarı henüz yapılandırılmamış. Sunucu ortam değişkenlerinde GEMINI_API_KEY tanımını kontrol edebilir veya durakları manuel olarak ekleyebilirsiniz.',
      { code: 'AI_NOT_CONFIGURED' },
    );
  }

  if (
    raw.includes('403') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('API_KEY_INVALID')
  ) {
    return new HttpApiError(
      403,
      'Gemini API anahtarı geçersiz veya yetkisiz görünüyor. Lütfen sunucu ortam değişkenlerini kontrol edin.',
      { code: 'AI_UNAUTHORIZED' },
    );
  }

  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return new HttpApiError(
      429,
      'Gemini API kullanım kotasına ulaşıldı. Biraz bekleyip tekrar deneyebilir veya durakları manuel ekleyebilirsiniz.',
      { code: 'AI_RATE_LIMITED' },
    );
  }

  return new HttpApiError(
    502,
    'Yapay zeka rota düzenleyicisine şu an ulaşılamıyor. Lütfen tekrar deneyin veya manuel durak ekleyin.',
    { code: 'AI_UPSTREAM_ERROR' },
  );
}
