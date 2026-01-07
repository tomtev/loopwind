/**
 * SDK Error Classes Tests
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  LoopwindError,
  ValidationError,
  FontError,
  RenderError,
  TimeoutError,
  ImageFetchError,
} from '../dist/sdk/index.js';

describe('LoopwindError', () => {
  test('creates error with message', () => {
    const error = new LoopwindError('Test error message');

    assert.ok(error instanceof Error);
    assert.ok(error instanceof LoopwindError);
    assert.strictEqual(error.name, 'LoopwindError');
    assert.strictEqual(error.message, 'Test error message');
  });

  test('has proper stack trace', () => {
    const error = new LoopwindError('Stack test');

    assert.ok(error.stack);
    assert.ok(error.stack.includes('Stack test'));
  });
});

describe('ValidationError', () => {
  test('creates error with all properties', () => {
    const error = new ValidationError(
      'Width must be positive',
      'width',
      'positive number',
      -100
    );

    assert.ok(error instanceof Error);
    assert.ok(error instanceof LoopwindError);
    assert.ok(error instanceof ValidationError);
    assert.strictEqual(error.name, 'ValidationError');
    assert.strictEqual(error.message, 'Width must be positive');
    assert.strictEqual(error.field, 'width');
    assert.strictEqual(error.expected, 'positive number');
    assert.strictEqual(error.received, -100);
  });

  test('can be caught as ValidationError', () => {
    try {
      throw new ValidationError('Invalid format', 'format', 'png|jpg|svg', 'bmp');
    } catch (e) {
      assert.ok(e instanceof ValidationError);
      if (e instanceof ValidationError) {
        assert.strictEqual(e.field, 'format');
        assert.strictEqual(e.expected, 'png|jpg|svg');
        assert.strictEqual(e.received, 'bmp');
      }
    }
  });
});

describe('FontError', () => {
  test('creates error with font name', () => {
    const error = new FontError('Font not found', 'Inter');

    assert.ok(error instanceof FontError);
    assert.strictEqual(error.name, 'FontError');
    assert.strictEqual(error.message, 'Font not found');
    assert.strictEqual(error.fontName, 'Inter');
    assert.strictEqual(error.fontPath, undefined);
  });

  test('creates error with font path', () => {
    const error = new FontError(
      'Failed to load font',
      'CustomFont',
      '/fonts/custom.woff2'
    );

    assert.strictEqual(error.fontName, 'CustomFont');
    assert.strictEqual(error.fontPath, '/fonts/custom.woff2');
  });
});

describe('RenderError', () => {
  test('creates error with stage', () => {
    const error = new RenderError('JSX rendering failed', 'jsx');

    assert.ok(error instanceof RenderError);
    assert.strictEqual(error.name, 'RenderError');
    assert.strictEqual(error.message, 'JSX rendering failed');
    assert.strictEqual(error.stage, 'jsx');
    assert.strictEqual(error.cause, undefined);
  });

  test('creates error with cause', () => {
    const originalError = new Error('Original error');
    const error = new RenderError('SVG failed', 'svg', originalError);

    assert.strictEqual(error.stage, 'svg');
    assert.strictEqual(error.cause, originalError);
    assert.strictEqual(error.cause?.message, 'Original error');
  });

  test('supports all stages', () => {
    const stages = ['jsx', 'svg', 'rasterize', 'encode'] as const;

    stages.forEach(stage => {
      const error = new RenderError(`Failed at ${stage}`, stage);
      assert.strictEqual(error.stage, stage);
    });
  });
});

describe('TimeoutError', () => {
  test('creates error with timeout values', () => {
    const error = new TimeoutError('Render timed out', 5000, 5123);

    assert.ok(error instanceof TimeoutError);
    assert.strictEqual(error.name, 'TimeoutError');
    assert.strictEqual(error.message, 'Render timed out');
    assert.strictEqual(error.timeout, 5000);
    assert.strictEqual(error.elapsed, 5123);
  });

  test('captures accurate timing info', () => {
    const error = new TimeoutError(
      'Operation exceeded time limit',
      30000,
      30456
    );

    assert.ok(error.elapsed >= error.timeout);
  });
});

describe('ImageFetchError', () => {
  test('creates error with URL', () => {
    const error = new ImageFetchError(
      'Failed to fetch image',
      'https://example.com/image.png'
    );

    assert.ok(error instanceof ImageFetchError);
    assert.strictEqual(error.name, 'ImageFetchError');
    assert.strictEqual(error.url, 'https://example.com/image.png');
    assert.strictEqual(error.status, undefined);
    assert.strictEqual(error.cause, undefined);
  });

  test('creates error with HTTP status', () => {
    const error = new ImageFetchError(
      'Image not found',
      'https://example.com/missing.png',
      404
    );

    assert.strictEqual(error.status, 404);
  });

  test('creates error with cause', () => {
    const networkError = new Error('Network error');
    const error = new ImageFetchError(
      'Connection failed',
      'https://example.com/image.png',
      undefined,
      networkError
    );

    assert.strictEqual(error.cause, networkError);
  });

  test('creates error with all properties', () => {
    const cause = new Error('SSL certificate error');
    const error = new ImageFetchError(
      'SSL error while fetching',
      'https://example.com/secure.png',
      0,
      cause
    );

    assert.strictEqual(error.url, 'https://example.com/secure.png');
    assert.strictEqual(error.status, 0);
    assert.strictEqual(error.cause, cause);
  });
});

describe('Error inheritance', () => {
  test('all errors are instances of Error', () => {
    const errors = [
      new LoopwindError('test'),
      new ValidationError('test', 'field', 'expected', 'received'),
      new FontError('test', 'font'),
      new RenderError('test', 'jsx'),
      new TimeoutError('test', 1000, 1000),
      new ImageFetchError('test', 'url'),
    ];

    errors.forEach(error => {
      assert.ok(error instanceof Error, `${error.name} should be an Error`);
    });
  });

  test('all errors are instances of LoopwindError', () => {
    const errors = [
      new ValidationError('test', 'field', 'expected', 'received'),
      new FontError('test', 'font'),
      new RenderError('test', 'jsx'),
      new TimeoutError('test', 1000, 1000),
      new ImageFetchError('test', 'url'),
    ];

    errors.forEach(error => {
      assert.ok(error instanceof LoopwindError, `${error.name} should be a LoopwindError`);
    });
  });

  test('specific errors are not instances of each other', () => {
    const validationError = new ValidationError('test', 'field', 'expected', 'received');
    const fontError = new FontError('test', 'font');

    assert.ok(!(validationError instanceof FontError));
    assert.ok(!(fontError instanceof ValidationError));
  });
});
