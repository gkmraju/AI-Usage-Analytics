use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct MetricBucket {
    key: String,
    total_tokens: u64,
    estimated_cost: f64,
    events: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DailyMetric {
    date: String,
    total_tokens: u64,
    estimated_cost: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionMetric {
    session_id: String,
    provider: String,
    project_path: Option<String>,
    model: Option<String>,
    started_at: String,
    ended_at: String,
    total_tokens: u64,
    estimated_cost: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct UsageSummary {
    tokens_today: u64,
    tokens_week: u64,
    tokens_month: u64,
    cost_today: f64,
    quota_used_percent: Option<f64>,
    remaining_quota_percent: Option<f64>,
    context_window_used_percent: Option<f64>,
    by_project: Vec<MetricBucket>,
    by_provider: Vec<MetricBucket>,
    by_model: Vec<MetricBucket>,
    daily_trend: Vec<DailyMetric>,
    sessions: Vec<SessionMetric>,
    updated_at: String,
}

#[tauri::command]
fn usage_summary() -> UsageSummary {
    UsageSummary {
        tokens_today: 124000,
        tokens_week: 640000,
        tokens_month: 1820000,
        cost_today: 2.4,
        quota_used_percent: Some(38.0),
        remaining_quota_percent: Some(62.0),
        context_window_used_percent: Some(42.0),
        by_project: vec![MetricBucket {
            key: "Project_AITokenLife".into(),
            total_tokens: 86000,
            estimated_cost: 1.62,
            events: 12,
        }],
        by_provider: vec![
            MetricBucket {
                key: "claude".into(),
                total_tokens: 70000,
                estimated_cost: 1.42,
                events: 10,
            },
            MetricBucket {
                key: "codex".into(),
                total_tokens: 43000,
                estimated_cost: 0.79,
                events: 8,
            },
        ],
        by_model: vec![MetricBucket {
            key: "claude-3-5-sonnet".into(),
            total_tokens: 70000,
            estimated_cost: 1.42,
            events: 10,
        }],
        daily_trend: vec![
            DailyMetric {
                date: "2026-06-08".into(),
                total_tokens: 92000,
                estimated_cost: 1.36,
            },
            DailyMetric {
                date: "2026-06-09".into(),
                total_tokens: 124000,
                estimated_cost: 2.4,
            },
        ],
        sessions: vec![SessionMetric {
            session_id: "claude-session-1".into(),
            provider: "claude".into(),
            project_path: Some("Project_AITokenLife".into()),
            model: Some("claude-3-5-sonnet".into()),
            started_at: "2026-06-09T09:00:00.000Z".into(),
            ended_at: "2026-06-09T11:00:00.000Z".into(),
            total_tokens: 70000,
            estimated_cost: 1.42,
        }],
        updated_at: "2026-06-09T11:00:00.000Z".into(),
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![usage_summary])
        .run(tauri::generate_context!())
        .expect("error while running AI Usage Analytics");
}
