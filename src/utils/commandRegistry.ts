export type ZpCommandCategory =
  | 'Execution'
  | 'Files'
  | 'Navigation'
  | 'AI Assistant'
  | 'Appearance'
  | 'Help';

export interface ZpCommand {
  id: string;
  label: string;
  category: ZpCommandCategory;
  shortcut?: string;
  keywords?: string[];
  disabled?: boolean;
  execute: () => void;
}
