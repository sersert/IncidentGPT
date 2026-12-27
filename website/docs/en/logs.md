# Attach log excerpts

Connect an existing OpenSearch or Elasticsearch index. The chart does not install a log collector.

## Read an excerpt <!-- why -->

```text
[ERROR ×156] catalogue-674f789b65: circuit breaker 'List' is open
[ERROR ×16]  catalogue-674f789b65: database connection error
[WARN ×3]    session-db-7979d74bb: Read-only file system
```

Here, 156 lines matched the same error. The count helps distinguish a repeated failure from an isolated message. The example counts log entries, not users or requests.

## Check the index <!-- requirements -->

Inspect a document from the affected namespace. The enricher looks for these fields in the search response.

| Field | Value |
| --- | --- |
| `@timestamp` | Time of the log entry |
| `log` or `message` | Log text |
| `kubernetes.namespace_name` | Namespace |
| `kubernetes.pod_name` | Pod name |

Check that exact matches on the Kubernetes fields work with their `.keyword` subfields. A mismatched mapping can return an empty result without a query error.

## Configure both services <!-- wiring -->

```yaml
incidentgpt-enricher:
  env:
    logsStoreUrl: "http://opensearch.logging.svc:9200"
    logsStoreUser: ""
    logsStoreIndex: "logs-*"
    logsRangeBefore: "10m"
    logsRangeAfter: "2m"
    logsMaxLines: "40"
  logsStore:
    existingSecret: ""
    passwordKey: password

incidentgpt-backend:
  env:
    LOGS_STORE_URL: "http://opensearch.logging.svc:9200"
    LOGS_STORE_INDEX: "logs-*"
```

Set `logsStoreUrl` to the API for enrichment and `LOGS_STORE_URL` to the API for the incident view. The optional `logsBaseUrl` opens the log viewer in a browser. For a password, use `logsStore.existingSecret` on each client that needs it.

## Collect with Fluent Bit <!-- collector -->

This example reads container logs from the `myapp` namespace on each node. Mount the node’s log directory in the collector and adjust the path, host and index prefix for your deployment.

```ini
[INPUT]
    Name tail
    Tag kube.myapp.*
    Path /var/log/containers/*_myapp_*.log
    multiline.parser docker, cri
    Mem_Buf_Limit 32MB
    Skip_Long_Lines On
    Inotify_Watcher Off

[FILTER]
    Name kubernetes
    Match kube.*
    Kube_Tag_Prefix kube.myapp.var.log.containers.
    Merge_Log On
    Keep_Log Off

[OUTPUT]
    Name opensearch
    Match kube.*
    Host opensearch.logging.svc
    Port 9200
    Logstash_Format On
    Logstash_Prefix logs-myapp
    Time_Key @timestamp
    Replace_Dots On
    Suppress_Type_Name On
```

For Elasticsearch, change the output name to `es`.

## Limit the excerpt <!-- prompt -->

These five lines come from one pod. Three database timeouts share a sample and a count. The warning stays separate.

![The enricher drops the INFO line and keeps one sample for three matching errors and one for the warning.](../../public/images/log-excerpt.svg)

The enricher searches around `startsAt`, prioritizes the affected pod, drops INFO lines and groups repeated errors. The chart defaults to ten minutes before the alert and two minutes after. Set `logsMaxLines` to limit the number of groups sent for analysis.

Check the [sanitizer rules](../../../docs/security/data-sanitizer-en.md) on sample logs before enabling external delivery.
