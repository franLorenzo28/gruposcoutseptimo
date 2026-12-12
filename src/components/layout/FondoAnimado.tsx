import { memo } from "react";

const BackgroundFX = memo(() => {
  return (
    <div
      className="ng-background-field pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    />
  );
});

BackgroundFX.displayName = "BackgroundFX";

export default BackgroundFX;
