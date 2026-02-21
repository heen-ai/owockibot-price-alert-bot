import winston from 'winston';
import { config } from './config';

const createLogger = () => {
  const formats = [
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ];

  if (process.env.NODE_ENV !== 'production') {
    formats.push(
      winston.format.colorize(),
      winston.format.printf(({ level, message, timestamp, ...meta }) => {
        return `${timestamp} [${level}]: ${message} ${
          Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
        }`;
      })
    );
  }

  const transports: winston.transport[] = [
    new winston.transports.Console({
      level: config.logging.level,
    }),
  ];

  if (config.logging.file) {
    transports.push(
      new winston.transports.File({
        filename: config.logging.file,
        level: config.logging.level,
        maxsize: 5242880, // 5MB
        maxFiles: 5,
      })
    );
  }

  return winston.createLogger({
    format: winston.format.combine(...formats),
    transports,
    exitOnError: false,
  });
};

export const logger = createLogger();