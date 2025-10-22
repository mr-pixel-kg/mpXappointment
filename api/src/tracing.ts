import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from '@opentelemetry/sdk-logs';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';
import { logs } from '@opentelemetry/api-logs';
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';

const otlpEndpoint =
  process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318';
const serviceName = process.env.OTEL_SERVICE_NAME || 'mpxappointment-api';
const serviceVersion = process.env.OTEL_SERVICE_VERSION || '1.0.0';
const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'development') {
  diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);
}

const resource = resourceFromAttributes({
  [ATTR_SERVICE_NAME]: serviceName,
  [ATTR_SERVICE_VERSION]: serviceVersion,
  environment: nodeEnv,
});

const traceExporter = new OTLPTraceExporter({
  url: `${otlpEndpoint}/v1/traces`,
});

const logExporter = new OTLPLogExporter({
  url: `${otlpEndpoint}/v1/logs`,
});

let exportCount = 0;
let exportErrorCount = 0;
const originalExport = traceExporter.export.bind(traceExporter);
traceExporter.export = function (spans, resultCallback) {
  exportCount++;
  const spanCount = Array.isArray(spans) ? spans.length : 0;
  console.log(
    `[OpenTelemetry] Exporting ${spanCount} span(s) (total exports: ${exportCount})`,
  );

  originalExport(spans, (result) => {
    if (result.code !== 0) {
      exportErrorCount++;
      console.error(
        `[OpenTelemetry] Export failed (error #${exportErrorCount}):`,
        result.error || 'Unknown error',
      );
    } else {
      console.log(`[OpenTelemetry] Export successful (${spanCount} spans)`);
    }
    resultCallback(result);
  });
};

const loggerProvider = new LoggerProvider({
  resource,
  processors: [new BatchLogRecordProcessor(logExporter)],
});
logs.setGlobalLoggerProvider(loggerProvider);

const spanProcessor = new BatchSpanProcessor(traceExporter, {
  maxQueueSize: 2048,
  maxExportBatchSize: 512,
  scheduledDelayMillis: 5000,
  exportTimeoutMillis: 30000,
});

const sdk = new NodeSDK({
  resource,
  traceExporter,
  spanProcessors: [spanProcessor],
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': { enabled: false },
      '@opentelemetry/instrumentation-dns': { enabled: false },
      '@opentelemetry/instrumentation-nestjs-core': {
        enabled: true,
      },
      '@opentelemetry/instrumentation-http': {
        enabled: true,
      },
      '@opentelemetry/instrumentation-express': {
        enabled: true,
      },
      '@opentelemetry/instrumentation-pino': {
        enabled: true,
        disableLogCorrelation: false,
      },
    }),
  ],
});

try {
  sdk.start();
  console.log('[OpenTelemetry] SDK started successfully');
} catch (error) {
  console.error('[OpenTelemetry] Failed to start SDK:', error);
}

process.on('beforeExit', () => {
  void (async () => {
    try {
      await sdk.shutdown();
    } catch (error) {
      console.error('[OpenTelemetry] Error during shutdown:', error);
    }
  })();
});
