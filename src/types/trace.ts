export interface ZpRuntimeVariable {
  name: string;
  type: 'Number' | 'String' | 'Boolean' | 'Null' | 'Function' | string;
  value: string;
  scopeDepth: number;
  scopeLabel: 'global' | 'local' | string;
}

export type ZpTraceEvent =
  | {
      type: 'variable_declaration';
      line: number;
      name: string;
      value: string;
      valueType: string;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    }
  | {
      type: 'variable_update';
      line: number;
      name: string;
      value: string;
      valueType: string;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    }
  | {
      type: 'expression_eval';
      line: number;
      left: string;
      op: string;
      right: string;
      value: string;
      valueType: string;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    }
  | {
      type: 'output';
      line: number;
      value: string;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    }
  | {
      type: 'branch';
      line: number;
      conditionValue: string;
      taken: 'then' | 'else' | 'none' | string;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    }
  | {
      type: 'loop_iteration';
      line: number;
      index: number;
      total: number;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    }
  | {
      type: 'call_enter';
      line: number;
      callee: string;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    }
  | {
      type: 'call_return';
      line: number;
      callee: string;
      value?: string;
      valueType?: string;
      scopeDepth: number;
      variables: ZpRuntimeVariable[];
    };
