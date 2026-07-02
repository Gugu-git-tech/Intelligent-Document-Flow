import { useQuery } from "@tanstack/react-query";
import { api, type AIInsights } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Lightbulb, TrendingUp, AlertTriangle, CheckSquare, RefreshCw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

const SEVERITY_STYLES = {
  info: "border-l-blue-500 bg-blue-500/5",
  warning: "border-l-yellow-500 bg-yellow-500/5",
  critical: "border-l-red-500 bg-red-500/5",
};

const SEVERITY_ICON_STYLES = {
  info: "text-blue-400",
  warning: "text-yellow-400",
  critical: "text-red-400",
};

function InsightCard({ title, description, severity, value }: {
  title: string; description: string; severity: "info" | "warning" | "critical"; value: string | null;
}) {
  return (
    <div className={`border-l-4 rounded-r-lg p-4 ${SEVERITY_STYLES[severity]}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`font-semibold text-sm ${SEVERITY_ICON_STYLES[severity]}`}>{title}</p>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>
        {value && (
          <span className="text-lg font-bold whitespace-nowrap shrink-0">{value}</span>
        )}
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, items, iconClass = "text-primary" }: {
  title: string;
  icon: React.ElementType;
  items: { title: string; description: string; severity: "info" | "warning" | "critical"; value: string | null }[];
  iconClass?: string;
}) {
  if (!items || items.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Icon className={`w-4 h-4 ${iconClass}`} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item, i) => <InsightCard key={i} {...item} />)}
      </CardContent>
    </Card>
  );
}

export default function Insights() {
  const { data, isLoading, refetch, isFetching } = useQuery<AIInsights>({
    queryKey: ["ai/insights"],
    queryFn: () => api.get("/ai/insights"),
    staleTime: 60000,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">AI Insights</h1>
          <p className="text-muted-foreground text-sm mt-1">Automated analysis of your document workflows</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : !data ? (
        <Card>
          <CardContent className="py-20 text-center text-muted-foreground">
            <Lightbulb className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p>Failed to load insights. Try refreshing.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-primary" />Executive Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed">{data.summary}</p>
              <p className="text-xs text-muted-foreground mt-3">
                Generated at {new Date(data.generatedAt).toLocaleString()}
              </p>
            </CardContent>
          </Card>

          {data.anomalies?.length > 0 && (
            <Section title="Anomalies" icon={AlertTriangle} items={data.anomalies} iconClass="text-red-400" />
          )}

          {data.trends?.length > 0 && (
            <Section title="Trends" icon={TrendingUp} items={data.trends} iconClass="text-blue-400" />
          )}

          {data.recommendations?.length > 0 && (
            <Section title="Recommendations" icon={CheckSquare} items={data.recommendations} iconClass="text-green-400" />
          )}

          <Card className="border-border/30 bg-card/20">
            <CardContent className="py-4">
              <div className="flex items-start gap-3 text-sm text-muted-foreground">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  For richer AI analysis, add your <code className="bg-muted px-1 py-0.5 rounded text-xs">OPENAI_API_KEY</code> as a project secret.
                  Without it, insights are generated using rule-based logic from your actual data.
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
