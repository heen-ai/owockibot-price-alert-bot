import { PriceMonitor } from '../services/monitor';
import { OwockibotApiService } from '../services/api';

// Mock the API service
jest.mock('../services/api');
const MockedApiService = OwockibotApiService as jest.MockedClass<typeof OwockibotApiService>;

describe('PriceMonitor', () => {
  let monitor: PriceMonitor;
  let mockApiService: jest.Mocked<OwockibotApiService>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create mock instance
    mockApiService = {
      getPriceData: jest.fn(),
      getCurrentRatio: jest.fn(),
      discoverRatioEndpoint: jest.fn(),
    } as any;
    
    MockedApiService.mockImplementation(() => mockApiService);
    
    monitor = new PriceMonitor();
  });

  afterEach(() => {
    monitor.stop();
  });

  describe('getCurrentRatio', () => {
    it('should return null when no price history exists', () => {
      const ratio = monitor.getCurrentRatio();
      expect(ratio).toBeNull();
    });
  });

  describe('getHealthCheck', () => {
    it('should return unhealthy status initially', () => {
      const health = monitor.getHealthCheck();
      expect(health.status).toBe('unhealthy');
      expect(health.errorCount).toBe(0);
      expect(health.lastSuccessfulFetch).toBe(0);
    });

    it('should have valid uptime', () => {
      const health = monitor.getHealthCheck();
      expect(health.uptime).toBeGreaterThan(0);
    });
  });

  describe('getStats', () => {
    it('should return valid stats object', () => {
      const stats = monitor.getStats();
      
      expect(stats).toHaveProperty('currentRatio');
      expect(stats).toHaveProperty('historySize');
      expect(stats).toHaveProperty('health');
      expect(stats).toHaveProperty('config');
      
      expect(stats.historySize).toBe(0);
      expect(stats.currentRatio).toBeNull();
      expect(stats.config).toHaveProperty('threshold');
      expect(stats.config).toHaveProperty('interval');
      expect(stats.config).toHaveProperty('cooldown');
    });
  });

  describe('start and stop', () => {
    it('should handle start and stop gracefully', async () => {
      // Mock the API service to prevent actual network calls
      mockApiService.getPriceData.mockResolvedValue({
        owockibot_eth_ratio: 0.001,
        timestamp: Date.now(),
        source: 'test',
      });

      await expect(monitor.start()).resolves.not.toThrow();
      expect(monitor.stop()).not.toThrow();
    });

    it('should not start twice', async () => {
      mockApiService.getPriceData.mockResolvedValue({
        owockibot_eth_ratio: 0.001,
        timestamp: Date.now(),
        source: 'test',
      });

      await monitor.start();
      await monitor.start(); // Should not throw or cause issues
      
      monitor.stop();
    });
  });
});