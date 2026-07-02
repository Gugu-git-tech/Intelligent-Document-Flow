import { useQuery } from "@tanstack/react-query";
import { api, type AIInsights } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Lightbulb, TrendingUp, AlertTriangle, CheckSquare, RefreshCw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

const SEVERITY_STYLES = {
  info: "border-l-cyan-400 bg-cyan-400/5",
  warning: "border-l-yellow-400 bg-yellow-400/5",
  critical: "border-l-red-400 bg-red-400/5",
};

const SEVERITY_TITLE = {
  info: "text-cyan-400",
  warning: "text-yellow-400",
  critical: "text-red-400",
};

function InsightCard({ title, description, severity, value }: {
  title: string; description: string; severity: "info" | "warning" | "critical"; value: string | null;
}) {
  return (
    <div className={`border-l-4 rounded-r-xl p-4 ${SEVERITY_STYLES[severity]}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`font-semibold text-sm ${SEVERITY_TITLE[severity]}`}>{title}</p>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{description}</p>
        </div>
        {value && <span className="text-base font-bold whitespace-nowrap shrink-0 tabular-nums">{value}</span>}
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, items, iconClass }: {
  title: string; icon: React.ElementType;
  items: { title: string; description: string; severity: "info" | "warning" | "critical"; value: string | null }[];
  iconClass?: string;
}) {
  if (!items?.length) return null;
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Icon className={`w-3.5 h-3.5 ${iconClass}`} />{title}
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
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">AI Insights</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Automated analysis of your document workflows</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10">
          <RefreshCw className={`w-3.5 h-3.5 mr-2 ${isFetching ? "animate-spin" : ""}`} />Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : !data ? (
        <Card className="border-border/50">
          <CardContent className="py-20 text-center text-muted-foreground">
            <Lightbulb className="w-14 h-14 mx-auto mb-4 opacity-15" />
            <p>Failed to load insights. Try refreshing.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-cyan-400/20 bg-cyan-400/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider flex items-center gap-2 text-cyan-400">
                <Lightbulb className="w-3.5 h-3.5" />Executive Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">{data.summary}</p>
              <p className="text-xs text-muted-foreground/50 mt-3">Generated {new Date(data.generatedAt).toLocaleString()}</p>
            </CardContent>
          </Card>

          {data.anomalies?.length > 0 && <Section title="Anomalies" icon={AlertTriangle} items={data.anomalies} iconClass="text-red-400" />}
          {data.trends?.length > 0 && <Section title="Trends" icon={TrendingUp} items={data.trends} iconClass="text-cyan-400" />}
          {data.recommendations?.length > 0 && <Section title="Recommendations" icon={CheckSquare} items={data.recommendations} iconClass="text-green-400" />}

          <Card className="border-border/30 bg-card/20">
            <CardContent className="py-4">
              <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-cyan-400/60" />
                <p>Add <code className="bg-muted px-1 py-0.5 rounded text-xs text-cyan-400">OPENAI_API_KEY</code> as a Replit secret for richer AI-powered analysis.</p>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
