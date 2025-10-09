type AdminHeaderProps = {
  formattedDate: string;
};

export default function AdminHeader({ formattedDate }: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-10 backdrop-blur border-b border-border px-4 py-3 bg-background/90">
      <h1 className="text-base font-semibold">Admin 管理頁面</h1>
      <p className="text-sm opacity-70">{formattedDate}</p>
    </header>
  );
}
