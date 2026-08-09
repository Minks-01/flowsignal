/** A single item's time spent in one stage. */
export interface StageVisit {
  stageId: string;
  enteredAt: Date;
  /** null while the item is still sitting in this stage. */
  exitedAt: Date | null;
}

/** One item moving through the workflow (e.g. one customer, one application, one order). */
export interface WorkflowItem {
  id: string;
  /** Full history of stages this item has passed through, in order. */
  history: StageVisit[];
  /** Convenience accessor: history[history.length - 1].stageId */
  currentStageId: string;
  /** True once the item has reached the final configured stage. */
  isComplete: boolean;
  /** Reason the item isn't moving, if it's currently sitting in a stage. */
  blockedReason: string | null;
}

export interface Dataset {
  items: WorkflowItem[];
  /** The synthetic "today" the dataset was generated relative to. */
  now: Date;
}
