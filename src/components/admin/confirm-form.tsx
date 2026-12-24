"use client";

export function ConfirmForm({
  message,
  action,
  children,
  className,
}: {
  message: string;
  action: (fd: FormData) => Promise<void>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
