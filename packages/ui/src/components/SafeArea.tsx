import React from "react";

type SafeAreaProps = {
  children: React.ReactNode;
  className?: string;
};

export function SafeArea({ children, className }: SafeAreaProps): JSX.Element {
  return (
    <div
      className={className}
      style={{
        paddingLeft: 16,
        paddingRight: 16,
        paddingTop: 16,
        paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))",
        maxWidth: 480,
        margin: "0 auto"
      }}
    >
      {children}
    </div>
  );
}



