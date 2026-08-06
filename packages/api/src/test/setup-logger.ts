import { Logger } from '@nestjs/common';

const SILENCED_METHODS = ['log', 'debug', 'verbose', 'warn', 'error', 'fatal'] as const;

function silenceLogger(): void {
  for (const method of SILENCED_METHODS) {
    jest.spyOn(Logger.prototype, method).mockImplementation(() => undefined);
  }
}

beforeEach(silenceLogger);

silenceLogger();
