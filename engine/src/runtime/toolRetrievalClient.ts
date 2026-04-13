import {
  toolRetrievalPlanRecordSchema,
  type ToolRetrievalPlanRecord
} from './competitiveParityContracts.js';

export type ToolRetrievalRequest = {
  query: string;
  subSphereId?: string;
  threshold?: number;
};

export type ToolRetrievalInvoker = (
  request: ToolRetrievalRequest
) => Promise<ToolRetrievalPlanRecord | unknown>;

export class ToolRetrievalClient {
  constructor(
    private readonly invoker?: ToolRetrievalInvoker,
    private readonly options: { failClosed?: boolean } = {}
  ) {}

  async retrieve(request: ToolRetrievalRequest): Promise<ToolRetrievalPlanRecord | null> {
    if (!this.invoker) {
      if (this.options.failClosed) {
        throw new Error('Tool retrieval is unavailable.');
      }
      return null;
    }

    const response = await this.invoker({
      query: request.query,
      subSphereId: request.subSphereId,
      threshold: request.threshold
    });

    try {
      return toolRetrievalPlanRecordSchema.parse(response);
    } catch (error) {
      if (this.options.failClosed) {
        throw error;
      }
      return null;
    }
  }
}
