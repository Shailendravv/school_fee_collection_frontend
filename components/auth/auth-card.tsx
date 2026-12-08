import { Card, CardContent } from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <p className="mb-4 text-center text-lg font-semibold">EduLedger</p>
        <Card>
          <CardContent className="grid gap-5">
            <div className="grid gap-1">
              <h1 className="text-2xl font-semibold">{title}</h1>
              <p className="text-muted-foreground">{description}</p>
            </div>
            {children}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
