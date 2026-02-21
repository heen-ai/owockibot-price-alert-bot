import axios, { AxiosInstance } from 'axios';
import { PriceData, ApiEndpoint } from '../types';
import { logger } from '../utils/logger';
import { config } from '../utils/config';

export class OwockibotApiService {
  private httpClient: AxiosInstance;
  private ratioEndpoint: ApiEndpoint | null = null;
  private lastFetchTime = 0;
  private cachedRatio: number | null = null;

  constructor() {
    this.httpClient = axios.create({
      timeout: 10000,
      headers: {
        'User-Agent': 'OwockibotPriceAlert/1.0.0',
        'Accept': 'application/json',
      },
    });

    this.httpClient.interceptors.response.use(
      (response) => {
        logger.debug('API request successful', {
          url: response.config.url,
          status: response.status,
        });
        return response;
      },
      (error) => {
        logger.warn('API request failed', {
          url: error.config?.url,
          status: error.response?.status,
          message: error.message,
        });
        return Promise.reject(error);
      }
    );
  }

  async discoverRatioEndpoint(): Promise<ApiEndpoint | null> {
    if (this.ratioEndpoint) {
      return this.ratioEndpoint;
    }

    logger.info('Discovering owockibot ratio API endpoint...');

    // Try custom URL first if provided
    if (config.api.customUrl) {
      const customEndpoint = { url: config.api.customUrl, method: 'GET' as const };
      if (await this.testEndpoint(customEndpoint)) {
        this.ratioEndpoint = customEndpoint;
        logger.info('Using custom API endpoint', { url: customEndpoint.url });
        return this.ratioEndpoint;
      }
    }

    // Try common endpoint patterns
    const possibleEndpoints = [
      `${config.api.baseUrl}/ratio-tracker`,
      `${config.api.baseUrl}/ratio`,
      `${config.api.baseUrl}/price/ratio`,
      `${config.api.baseUrl}/stats/ratio`,
      `https://stats.owockibot.xyz/api/ratio`,
      `https://www.owockibot.xyz/stats/ratio`,
    ];

    for (const url of possibleEndpoints) {
      const endpoint = { url, method: 'GET' as const };
      try {
        if (await this.testEndpoint(endpoint)) {
          this.ratioEndpoint = endpoint;
          logger.info('Discovered ratio API endpoint', { url });
          return this.ratioEndpoint;
        }
      } catch (error) {
        logger.debug('Endpoint test failed', { url, error: error instanceof Error ? error.message : 'Unknown error' });
      }
    }

    logger.error('Failed to discover ratio API endpoint');
    return null;
  }

  private async testEndpoint(endpoint: ApiEndpoint): Promise<boolean> {
    try {
      const response = await this.httpClient.get(endpoint.url);
      
      // Check if response looks like ratio data
      const data = response.data;
      
      // Look for ratio-like data in various formats
      if (typeof data === 'number') {
        return true; // Simple number ratio
      }
      
      if (typeof data === 'object' && data !== null) {
        // Look for ratio fields
        const ratioFields = ['ratio', 'owockibot_eth_ratio', 'price_ratio', 'current_ratio'];
        for (const field of ratioFields) {
          if (field in data && typeof data[field] === 'number') {
            return true;
          }
        }
        
        // Look for nested ratio data
        if (data.data && typeof data.data === 'object') {
          for (const field of ratioFields) {
            if (field in data.data && typeof data.data[field] === 'number') {
              return true;
            }
          }
        }
      }
      
      return false;
    } catch {
      return false;
    }
  }

  async getCurrentRatio(): Promise<number> {
    const now = Date.now();
    
    // Use cached value if recent (within 30 seconds)
    if (this.cachedRatio && now - this.lastFetchTime < 30000) {
      return this.cachedRatio;
    }

    const endpoint = await this.discoverRatioEndpoint();
    if (!endpoint) {
      throw new Error('No working ratio API endpoint found');
    }

    try {
      const response = await this.httpClient.get(endpoint.url);
      const ratio = this.extractRatioFromResponse(response.data);
      
      this.cachedRatio = ratio;
      this.lastFetchTime = now;
      
      logger.debug('Fetched current ratio', { ratio, endpoint: endpoint.url });
      return ratio;
    } catch (error) {
      logger.error('Failed to fetch current ratio', {
        endpoint: endpoint.url,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  private extractRatioFromResponse(data: any): number {
    // Handle direct number response
    if (typeof data === 'number') {
      return data;
    }

    if (typeof data !== 'object' || data === null) {
      throw new Error('Invalid API response format');
    }

    // Try common ratio field names
    const ratioFields = ['ratio', 'owockibot_eth_ratio', 'price_ratio', 'current_ratio'];
    
    for (const field of ratioFields) {
      if (field in data && typeof data[field] === 'number') {
        return data[field];
      }
    }

    // Try nested data
    if (data.data && typeof data.data === 'object') {
      for (const field of ratioFields) {
        if (field in data.data && typeof data.data[field] === 'number') {
          return data.data[field];
        }
      }
    }

    // Try to find any numeric field that could be a ratio
    const numericFields = Object.entries(data).filter(([_, value]) => typeof value === 'number');
    if (numericFields.length === 1) {
      return numericFields[0]![1] as number;
    }

    throw new Error('Could not extract ratio from API response');
  }

  async getPriceData(): Promise<PriceData> {
    const ratio = await this.getCurrentRatio();
    const endpoint = this.ratioEndpoint;
    
    return {
      owockibot_eth_ratio: ratio,
      timestamp: Date.now(),
      source: endpoint?.url || 'unknown',
    };
  }
}