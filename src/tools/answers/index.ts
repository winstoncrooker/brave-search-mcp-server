import type { TextContent, ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import API from '../../BraveAPI/index.js';
import config from '../../config.js';
import { type McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  AnswersInputSchema,
  RequestBodySchema,
  RequestHeadersSchema,
  type AnswersInput as QueryParams,
} from './schemas/input.js';
import { type AnswersResponse, AnswersResponseChunkSchema } from './schemas/output.js';
import { parseServerSentEvents } from 'parse-sse';

export const name = 'brave_answers';

export const annotations: ToolAnnotations = {
  title: 'Brave Answers',
  openWorldHint: true,
};

export const description = `
    Returns AI-grounded answers to questions using Brave's Answers API.
`;

export const execute = async (params: QueryParams) => {
  const parsedParams = RequestBodySchema.parse(params);
  const parsedHeaders = RequestHeadersSchema.parse(params);

  if (parsedParams.stream !== false) {
    const result = await fetch('https://api.search.brave.com/res/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Subscription-Token': config.braveAnswersApiKey,
      },
      body: JSON.stringify(parsedParams),
    });

    if (!result.ok) {
      throw new Error(`Failed to fetch answers: ${result.statusText}`);
    }

    for await (const { type, data, lastEventId, retry } of parseServerSentEvents(result)) {
      console.log(`Data COntent: ${data}`);
    }

    return {
      content: [{ type: 'text', text: 'success' } as TextContent],
      isError: false,
      structuredContent: result,
    };
  }

  let api_key = config.braveAnswersApiKey;

  if (!api_key) {
    console.warn('No Brave Answers API key provided, using Brave API key instead.');
    api_key = config.braveApiKey;
  }

  const response = await fetch('https://api.search.brave.com/res/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Subscription-Token': api_key,
    },
    body: JSON.stringify(parsedParams),
  });

  if (!response.ok) {
    let errorMessage = `${response.status} ${response.statusText}`;

    try {
      const responseBody = await response.json();
      errorMessage += `\n${JSON.stringify(responseBody, null, 2)}`;
    } catch (error) {
      errorMessage += `\n${await response.text()}`;
    }

    throw new Error(errorMessage);
  }

  const data = await response.json();
  return {
    content: [{ type: 'text', text: JSON.stringify(data) } as TextContent],
    isError: false,
    structuredContent: data,
  };
};

export const register = (mcpServer: McpServer) => {
  mcpServer.registerTool(
    name,
    {
      title: name,
      description: description,
      inputSchema: AnswersInputSchema.shape,
      outputSchema: AnswersResponseChunkSchema.shape,
      annotations: annotations,
    },
    execute
  );
};

export default {
  name,
  description,
  annotations,
  inputSchema: AnswersInputSchema.shape,
  outputSchema: AnswersResponseChunkSchema.shape,
  execute,
  register,
};
