import { forwardRef, type ReactNode } from "react";
import Box from "@mui/material/Box";
import "./rds-comp-app-shell.scss";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";

export interface RdsCompAppShellItemProps extends RdsStylingProps {
  title: string;
  children: ReactNode;
}

const RdsCompAppShellItem = forwardRef<HTMLDivElement, RdsCompAppShellItemProps>(function RdsCompAppShellItem(
  { title, children, className, sx, style },
  ref
) {
  return (
    <Box
      ref={ref}
      className={joinClassNames("rds-comp-app-shell-item", className)}
      sx={sx}
      style={style}
    >
      <h2 className="rds-comp-app-shell-item__header">{title}</h2>
      <div className="rds-comp-app-shell-item__content">{children}</div>
    </Box>
  );
});
RdsCompAppShellItem.displayName = "RdsCompAppShellItem";

export default RdsCompAppShellItem;
