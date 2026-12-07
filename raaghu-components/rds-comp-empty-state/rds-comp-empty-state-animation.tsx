import Lottie from "lottie-react";
import illustrationLight from "./illustration-light.json";
import illustrationDark from "./illustration-dark.json";

export default function RdsCompEmptyStateAnimation({ dark }: Readonly<{ dark: boolean }>) {
  return (
    <Lottie
      animationData={dark ? illustrationDark : illustrationLight}
      loop
      autoplay
      style={{ width: "100%", height: "100%" }}
      data-testid="emptyStateLottie"
    />
  );
}
