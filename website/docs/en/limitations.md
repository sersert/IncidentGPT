# Deployment limits

Review these settings before connecting a production receiver or sending incident data to an external service.

## Group membership <!-- correlation-limits -->

The default key is `grp:{namespace}`. Two unrelated alerts can arrive in the same 40-second window, and a failure across namespaces can produce several incidents. Check the alert list before drawing a conclusion.

Optional [dependency correlation](../../../docs/roadmap/dependency-correlation.md) follows at most one declared dependency. Verify that declarations still match the deployment.

## Model output <!-- llm -->

Compare any proposed cause with the time of the failure and the data collected for that interval. A confidence score is the model’s own estimate. Review commands before running them. The worker never applies a suggested change to the cluster.

You can [compare models](../../../docs/model-evaluation.md) on saved test cases. Evaluation requests can incur charges and leave live incident analyses unchanged.

## Redis storage <!-- storage -->

The chart installs one Redis instance with a 2 GiB volume. Monitor disk space, back up the volume and test a restore. The default in-memory fallback loses history on restart. Durable jobs and AI control depend on Redis.

## Access and data <!-- security -->

Replace the chart’s example credentials before exposing the UI. Configure HTTPS and check the source ranges in the ingress NetworkPolicy. A read-only account can see the same data as an administrator.

[Sanitizer](../../../docs/security/data-sanitizer-en.md) masks values that match its rules. Check the fields that reach Telegram and your model provider. Keep tokens, Kubernetes Secrets and full configuration dumps out of alert annotations and logs.

## Replicas and retries <!-- scaling -->

The default grouping timer runs in the enricher process. For multiple replicas, review [durable delivery](../../../docs/roadmap/evidence-and-delivery.md) and drain pending groups before switching modes. A retried notification can appear more than once.

Limit the number of metric series and set `LOGS_MAX_LINES` to control prompt size. Check Telegram and model provider rate limits against a busy period.
