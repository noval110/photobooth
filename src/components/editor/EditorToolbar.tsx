import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "../common/Button";

type Props = {
  onBack: () => void;
  onFinish: () => void;
};

export function EditorToolbar({ onBack, onFinish }: Props) {
  return (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={onBack} icon={<ArrowLeft className="size-4" aria-hidden />}>
        <span className="sm:hidden">Camera</span>
        <span className="hidden sm:inline">Back to Camera</span>
      </Button>
      <Button onClick={onFinish} iconRight={<ArrowRight className="size-4" aria-hidden />} className="flex-1">
        Finish
      </Button>
    </div>
  );
}
