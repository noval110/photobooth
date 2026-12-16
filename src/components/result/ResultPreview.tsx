type Props = {
  url: string;
  width: number;
  height: number;
  transparent: boolean;
  templateName: string;
};

/** Shows the exact image that will be downloaded (the encoded PNG, not a re-render). */
export function ResultPreview({ url, width, height, transparent, templateName }: Props) {
  const isStrip = height / width > 2;
  return (
    <figure className="bg-stage flex w-full items-center justify-center rounded-[24px] px-6 py-8 sm:py-10">
      <img
        src={url}
        width={width}
        height={height}
        alt={`Your finished ${templateName} photo`}
        className={`animate-rise-in h-auto rounded-[4px] shadow-print ${transparent ? "bg-checker" : ""} ${
          isStrip ? "max-h-[min(72dvh,760px)] w-auto max-w-full" : "max-h-[min(70dvh,720px)] w-auto max-w-full"
        }`}
        draggable={false}
      />
    </figure>
  );
}
