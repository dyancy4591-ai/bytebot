import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  isComputerToolUseContentBlock,
  isImageContentBlock,
  isUserActionContentBlock,
  MessageContentBlock,
  MessageContentType,
  TextContentBlock,
  ThinkingContentBlock,
  ToolUseContentBlock,
} from '@bytebot/shared';
import {
  BytebotAgentService,
  BytebotAgentInterrupt,
  BytebotAgentResponse,
} from '../agent/agent.types';
import { Message, Role } from '@prisma/client';
import { googleTools } from './google.tools';
import {
  Content,
  GenerateContentResponse,
  GoogleGenAI,
  Part,
} from '@google/genai';
import { v4 as uuid } from 'uuid';
import { DEFAULT_MODEL } from './google.constants';
import {
  retryWithBackoff,
  isRateLimitError,
  RequestThrottler,
} from '../common/retry.util';

@Injectable()
export class GoogleService implements BytebotAgentService {
  private readonly google: GoogleGenAI;
  private readonly logger = new Logger(GoogleService.name);
  private readonly throttler: RequestThrottler;
  private readonly maxRetries: number;
  private readonly retryEnabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');

    if (!apiKey) {
      this.logger.warn(
        'GEMINI_API_KEY is not set. GoogleService will not work properly.',
      );
    }

    this.google = new GoogleGenAI({
      apiKey: apiKey || 'dummy-key-for-initialization',
    });

    // Configure retry and throttling settings
    this.maxRetries = parseInt(
      this.configService.get<string>('GEMINI_MAX_RETRIES') || '5',
      10,
    );
    this.retryEnabled =
      this.configService.get<string>('GEMINI_RETRY_ENABLED') !== 'false';

    const throttleDelayMs = parseInt(
      this.configService.get<string>('GEMINI_THROTTLE_MS') || '500',
      10,
    );
    this.throttler = new RequestThrottler(
      throttleDelayMs,
      GoogleService.name,
    );

    this.logger.log(
      `GoogleService initialized with retry=${this.retryEnabled}, maxRetries=${this.maxRetries}, throttle=${throttleDelayMs}ms`,
    );
  }

  async generateMessage(
    systemPrompt: string,
    messages: Message[],
    model: string = DEFAULT_MODEL.name,
    useTools: boolean = true,
    signal?: AbortSignal,
  ): Promise<BytebotAgentResponse> {
    try {
      // Apply throttling to prevent rapid-fire requests
      await this.throttler.throttle();

      const maxTokens = 8192;

      // Convert our message content blocks to Anthropic's expected format
      const googleMessages = this.formatMessagesForGoogle(messages);

      // Wrap the API call with retry logic
      const makeRequest = async (): Promise<GenerateContentResponse> => {
        // Check if request was aborted before making the call
        if (signal?.aborted) {
          throw new Error('AbortError: Request was aborted');
        }

        return await this.google.models.generateContent({
          model,
          contents: googleMessages,
          config: {
            thinkingConfig: {
              thinkingBudget: 24576,
            },
            maxOutputTokens: maxTokens,
            systemInstruction: systemPrompt,
            tools: useTools
              ? [
                  {
                    functionDeclarations: googleTools,
                  },
                ]
              : [],
            abortSignal: signal,
          },
        });
      };

      const response: GenerateContentResponse = this.retryEnabled
        ? await retryWithBackoff(makeRequest, {
            maxRetries: this.maxRetries,
            initialDelayMs: 1000,
            maxDelayMs: 32000,
            backoffMultiplier: 2,
            jitterFactor: 0.25,
            onRetry: (error, attempt, delayMs) => {
              if (isRateLimitError(error)) {
                this.logger.warn(
                  `Rate limit hit on attempt ${attempt}/${this.maxRetries + 1}. ` +
                    `Retrying in ${delayMs}ms. Error: ${error.message}`,
                );
              } else {
                this.logger.warn(
                  `Retryable error on attempt ${attempt}/${this.maxRetries + 1}. ` +
                    `Retrying in ${delayMs}ms. Error: ${error.message}`,
                );
              }
            },
          })
        : await makeRequest();

      const candidate = response.candidates?.[0];

      if (!candidate) {
        throw new Error('No candidate found in response');
      }

      const content = candidate.content;

      if (!content) {
        throw new Error('No content found in candidate');
      }

      if (!content.parts) {
        throw new Error('No parts found in content');
      }

      return {
        contentBlocks: this.formatGoogleResponse(content.parts),
        tokenUsage: {
          inputTokens: response.usageMetadata?.promptTokenCount || 0,
          outputTokens: response.usageMetadata?.candidatesTokenCount || 0,
          totalTokens: response.usageMetadata?.totalTokenCount || 0,
        },
      };
    } catch (error) {
      if (error.message?.includes('AbortError')) {
        throw new BytebotAgentInterrupt();
      }

      // Provide helpful error messages for rate limits
      if (isRateLimitError(error)) {
        const errorMessage =
          `Google Gemini API rate limit exceeded. ` +
          `This usually happens when using the free tier or when making too many requests. ` +
          `Suggestions: ` +
          `1) Upgrade your Google AI API tier for higher limits, ` +
          `2) Reduce the frequency of tasks, ` +
          `3) Wait a few minutes before trying again. ` +
          `Original error: ${error.message}`;

        this.logger.error(errorMessage);
        throw new Error(errorMessage);
      }

      this.logger.error(
        `Error sending message to Google Gemini: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Convert our MessageContentBlock format to Google Gemini's message format
   */
  private formatMessagesForGoogle(messages: Message[]): Content[] {
    const googleMessages: Content[] = [];

    // Process each message content block
    for (const message of messages) {
      const messageContentBlocks = message.content as MessageContentBlock[];

      const parts: Part[] = [];

      if (
        messageContentBlocks.every((block) => isUserActionContentBlock(block))
      ) {
        const userActionContentBlocks = messageContentBlocks.flatMap(
          (block) => block.content,
        );
        for (const block of userActionContentBlocks) {
          if (isComputerToolUseContentBlock(block)) {
            parts.push({
              text: `User performed action: ${block.name}\n${JSON.stringify(block.input, null, 2)}`,
            });
          } else if (isImageContentBlock(block)) {
            parts.push({
              inlineData: {
                data: block.source.data,
                mimeType: block.source.media_type,
              },
            });
          }
        }
      } else {
        for (const block of messageContentBlocks) {
          switch (block.type) {
            case MessageContentType.Text:
              parts.push({
                text: block.text,
              });
              break;
            case MessageContentType.ToolUse:
              parts.push({
                functionCall: {
                  id: block.id,
                  name: block.name,
                  args: block.input,
                },
              });
              break;
            case MessageContentType.Image:
              parts.push({
                inlineData: {
                  data: block.source.data,
                  mimeType: block.source.media_type,
                },
              });
              break;
            case MessageContentType.ToolResult: {
              const toolResultContentBlock = block.content[0];
              if (toolResultContentBlock.type === MessageContentType.Image) {
                parts.push({
                  functionResponse: {
                    id: block.tool_use_id,
                    name: 'screenshot',
                    response: {
                      ...(!block.is_error && {
                        output: 'screenshot successful',
                      }),
                      ...(block.is_error && { error: block.content[0] }),
                    },
                  },
                });
                parts.push({
                  inlineData: {
                    data: toolResultContentBlock.source.data,
                    mimeType: toolResultContentBlock.source.media_type,
                  },
                });
                break;
              }

              parts.push({
                functionResponse: {
                  id: block.tool_use_id,
                  name: this.getToolName(block.tool_use_id, messages),
                  response: {
                    ...(!block.is_error && { output: block.content[0] }),
                    ...(block.is_error && { error: block.content[0] }),
                  },
                },
              });
              break;
            }
            case MessageContentType.Thinking:
              parts.push({
                text: block.thinking,
                thoughtSignature: block.signature,
                thought: true,
              });
              break;
            default:
              parts.push({
                text: JSON.stringify(block),
              });
              break;
          }
        }
      }

      googleMessages.push({
        role: message.role === Role.USER ? 'user' : 'model',
        parts: parts,
      });
    }

    return googleMessages;
  }

  // Find the content block with the tool_use_id and return the name
  private getToolName(
    tool_use_id: string,
    messages: Message[],
  ): string | undefined {
    const toolMessage = messages.find((message) =>
      (message.content as MessageContentBlock[]).some(
        (block) =>
          block.type === MessageContentType.ToolUse && block.id === tool_use_id,
      ),
    );
    if (!toolMessage) {
      return undefined;
    }

    const toolBlock = (toolMessage.content as MessageContentBlock[]).find(
      (block) =>
        block.type === MessageContentType.ToolUse && block.id === tool_use_id,
    );
    if (!toolBlock) {
      return undefined;
    }
    return (toolBlock as ToolUseContentBlock).name;
  }

  /**
   * Convert Google Gemini's response content to our MessageContentBlock format
   */
  private formatGoogleResponse(parts: Part[]): MessageContentBlock[] {
    return parts.map((part) => {
      if (part.text) {
        return {
          type: MessageContentType.Text,
          text: part.text,
        } as TextContentBlock;
      }

      if (part.thought) {
        return {
          type: MessageContentType.Thinking,
          signature: part.thoughtSignature,
          thinking: part.text,
        } as ThinkingContentBlock;
      }

      if (part.functionCall) {
        return {
          type: MessageContentType.ToolUse,
          id: part.functionCall.id || uuid(),
          name: part.functionCall.name,
          input: part.functionCall.args,
        } as ToolUseContentBlock;
      }

      this.logger.warn(`Unknown content type from Google: ${part}`);
      return {
        type: MessageContentType.Text,
        text: JSON.stringify(part),
      } as TextContentBlock;
    });
  }
}
