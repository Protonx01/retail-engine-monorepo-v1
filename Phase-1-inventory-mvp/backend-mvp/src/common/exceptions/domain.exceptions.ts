import { HttpException, HttpStatus } from '@nestjs/common';

export class InsufficientStockException extends HttpException {
  constructor(skuCode: string, locationName: string) {
    super(
      {
        code: 'INSUFFICIENT_STOCK',
        message: `Not enough stock for SKU ${skuCode} at location ${locationName}`,
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class DocumentAlreadyConfirmedException extends HttpException {
  constructor(documentType: string, documentNumber: string) {
    super(
      {
        code: 'DOCUMENT_ALREADY_CONFIRMED',
        message: `${documentType} ${documentNumber} has already been confirmed and cannot be modified`,
        statusCode: HttpStatus.CONFLICT,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class InvalidTransferException extends HttpException {
  constructor(message: string) {
    super(
      {
        code: 'INVALID_TRANSFER',
        message,
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class UnauthorizedLocationAccessException extends HttpException {
  constructor() {
    super(
      {
        code: 'UNAUTHORIZED_LOCATION_ACCESS',
        message: 'You do not have access to the requested location',
        statusCode: HttpStatus.FORBIDDEN,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class NoPriceConfiguredException extends HttpException {
  constructor(skuCode: string, channel: string) {
    super(
      {
        code: 'NO_PRICE_CONFIGURED',
        message: `No price configured for SKU ${skuCode} on channel ${channel}`,
        statusCode: HttpStatus.NOT_FOUND,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class PaymentTerminalException extends HttpException {
  constructor(message: string) {
    super(
      {
        code: 'PAYMENT_TERMINAL_ERROR',
        message,
        statusCode: HttpStatus.BAD_GATEWAY,
      },
      HttpStatus.BAD_GATEWAY,
    );
  }
}
