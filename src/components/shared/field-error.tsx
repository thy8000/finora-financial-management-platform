export function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) {
    return null;
  }

  return (
    <p className="text-xs text-destructive" role="alert">
      {messages[0]}
    </p>
  );
}
