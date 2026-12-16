import { Camera, ImageUp, LayoutTemplate, RefreshCcw } from "lucide-react";
import { useBooth } from "../../context/BoothContext";
import { CUSTOM_TEMPLATE_ID } from "../../data/customTemplate";
import { LinkButton } from "./Button";
import { EmptyState } from "./StatePanel";

type Props = {
  reason: "no-template" | "no-photos";
  /** The page was reloaded, which clears photos (they are never stored). */
  afterReload?: boolean;
};

const WORDS = ["zero", "one", "two", "three", "four"];

/** Friendly dead-end replacement when a route is opened without the session it needs. */
export function SessionRecovery({ reason, afterReload }: Props) {
  const { state, photoCount } = useBooth();

  if (reason === "no-template") {
    // The custom template is selected, but its uploaded image didn't survive a reload.
    if (state.templateId === CUSTOM_TEMPLATE_ID && state.custom.saved) {
      return (
        <div className="mx-auto max-w-lg rounded-[24px] border border-line bg-surface shadow-soft">
          <EmptyState
            icon={<ImageUp className="size-5" />}
            title="Upload your design again"
            description="Your design only lives in this tab's memory, so refreshing the page cleared it. Your photo slots were kept: upload the same file and you're ready to go."
            actions={
              <>
                <LinkButton to="/custom" icon={<ImageUp className="size-4" aria-hidden />}>
                  Upload design
                </LinkButton>
                <LinkButton to="/templates" variant="secondary">
                  Choose a theme
                </LinkButton>
              </>
            }
          />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-lg rounded-[24px] border border-line bg-surface shadow-soft">
        <EmptyState
          icon={<LayoutTemplate className="size-5" />}
          title="Let's pick a style first"
          description="Your session doesn't have a template yet. Choose one and we'll take you to the camera."
          actions={<LinkButton to="/templates">Choose a template</LinkButton>}
        />
      </div>
    );
  }

  const one = photoCount === 1;
  return (
    <div className="mx-auto max-w-lg rounded-[24px] border border-line bg-surface shadow-soft">
      <EmptyState
        icon={afterReload ? <RefreshCcw className="size-5" /> : <Camera className="size-5" />}
        title={afterReload ? "Your photos were cleared" : one ? "We need your photo first" : `We need ${WORDS[photoCount] ?? photoCount} photos first`}
        description={
          afterReload
            ? "Photos only live in this tab's memory for privacy, so refreshing the page removes them. Your template and style choices were kept."
            : one
              ? "Take your photo in the Camera Studio, then come back to style it."
              : `Take all ${WORDS[photoCount] ?? photoCount} photos in the Camera Studio, then come back to style them.`
        }
        actions={
          <>
            <LinkButton to="/booth" icon={<Camera className="size-4" aria-hidden />}>
              Go to camera
            </LinkButton>
            <LinkButton to="/templates" variant="secondary">
              Change template
            </LinkButton>
          </>
        }
      />
    </div>
  );
}
