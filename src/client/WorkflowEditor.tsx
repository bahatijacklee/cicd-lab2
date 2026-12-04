import CodeMirror from '@uiw/react-codemirror';
import { yaml } from '@codemirror/lang-yaml';
import { EditorView } from '@codemirror/view';

export default function WorkflowEditor({
  value,
  theme,
  onChange,
}: {
  value: string;
  theme: 'dark' | 'light';
  onChange: (value: string) => void;
}) {
  return (
    <CodeMirror
      value={value}
      height="390px"
      theme={theme}
      extensions={[yaml(), EditorView.contentAttributes.of({ 'aria-label': 'GitHub Actions workflow YAML' })]}
      basicSetup={{ lineNumbers: true, tabSize: 2, foldGutter: true, indentOnInput: true }}
      onChange={onChange}
    />
  );
}
