---
tags: ["backend"]
---

# SeaweedFS Ultimate Guide

> The official SeaweedFS Wiki is written terribly, so after many days of research I came up with a solution.

## Docker Compose Configuration

`weed server` runs master, volume, filer, S3 and WebDAV inside a single container. It is far simpler than splitting them into four master/volume/filer/s3 containers, and is plenty for a single-machine deployment.

> [!WARNING]
> Do not set `volumeSizeLimitMB` too large. By default a single collection (corresponding to an S3 bucket) creates at least 7 volumes; with preallocation enabled this quickly eats up the disk. Here preallocation is disabled, and `WEED_MASTER_VOLUME_GROWTH_COPY_1` reduces each volume growth to a single volume.

```yml {filename="docker-compose.yml"}
name: seaweedfs

services:
  seaweedfs:
    image: chrislusf/seaweedfs:latest

    container_name: seaweedfs
    restart: unless-stopped
    command:
      - server
      - -ip=127.0.0.1
      - -ip.bind=0.0.0.0
      - -disableHttp=true

      - -master.telemetry=false
      - -master.peers=none

      - -master.volumeSizeLimitMB=64
      - -master.volumePreallocate=false
      - -master.defaultReplication=000
      - -volume.max=0
      - -volume.minFreeSpace=1GiB

      - -s3
      - -s3.ip.bind=0.0.0.0
      - -s3.config=/etc/seaweedfs/s3.json
      - -s3.port.iceberg=0
      - -s3.port.lance=0
      - -s3.iam=false
      - -s3.domainName=s3.mioyi.net
      - -s3.externalUrl=https://s3.mioyi.net
      - -s3.allowDeleteBucketNotEmpty=false

      - -webdav
      - -webdav.cacheCapacityMB=0

    environment:
      WEED_MASTER_VOLUME_GROWTH_COPY_1: "1"

    networks:
      - seaweedfs
      - caddy

    volumes:
      - ./s3.json:/etc/seaweedfs/s3.json:ro
      - data:/data

networks:
  seaweedfs:
    name: seaweedfs
  caddy:
    external: true

volumes:
  data:
    name: seaweedfs
```

Parameters (see [Production Setup](https://github.com/seaweedfs/seaweedfs/wiki/Production-Setup)):

| Parameter                               | Description                                                                                                                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-ip=127.0.0.1`                         | Address the components advertise to each other. They all live in one container, so loopback is enough                                                                                               |
| `-ip.bind=0.0.0.0`                      | Listen on all interfaces, otherwise other containers on the same Docker network cannot reach it                                                                                                     |
| `-disableHttp=true`                     | Disable the HTTP APIs of master and filer, keeping only gRPC; S3 and WebDAV are unaffected                                                                                                          |
| `-master.telemetry=false`               | Disable telemetry                                                                                                                                                                                   |
| `-master.peers=none`                    | Single-master mode: skips leader election wait, starts faster                                                                                                                                       |
| `-master.volumeSizeLimitMB=64`          | Size limit of a single volume                                                                                                                                                                       |
| `-master.volumePreallocate=false`       | Do not preallocate disk space for volumes                                                                                                                                                           |
| `-master.defaultReplication=000`        | No replicas, the only option on a single machine. See [Replication](https://github.com/seaweedfs/seaweedfs/wiki/Replication)                                                                        |
| `-volume.max=0`                         | Volume count limit is computed as free disk space ÷ volume size, avoiding [no free volumes left](https://github.com/seaweedfs/seaweedfs/wiki/S3-API-FAQ#can-not-upload-due-to-no-free-volumes-left) |
| `-volume.minFreeSpace=1GiB`             | Mark all volumes read-only when free disk space drops below 1GiB, so the disk never fills up                                                                                                        |
| `-s3`                                   | Start the S3 gateway on port 8333                                                                                                                                                                   |
| `-s3.config`                            | Static S3 identity config, see below                                                                                                                                                                |
| `-s3.port.iceberg=0` `-s3.port.lance=0` | Disable the unused Iceberg REST Catalog and Lance Namespace servers                                                                                                                                 |
| `-s3.iam=false`                         | Disable the IAM API embedded on the S3 port; permissions come solely from the static config file                                                                                                    |
| `-s3.domainName`                        | Enable Virtual Host Style (`{bucket}.s3.mioyi.net`)                                                                                                                                                 |
| `-s3.externalUrl`                       | The URL clients actually use; tried first when verifying signatures behind a reverse proxy                                                                                                          |
| `-s3.allowDeleteBucketNotEmpty=false`   | Refuse to delete non-empty buckets                                                                                                                                                                  |
| `-webdav`                               | Start WebDAV on port 7333. You can put OpenList (successor of AList) in front of it as a file manager                                                                                               |
| `-webdav.cacheCapacityMB=0`             | Disable the WebDAV local cache                                                                                                                                                                      |
| `WEED_MASTER_VOLUME_GROWTH_COPY_1=1`    | Equivalent to `copy_1 = 1` under `[master.volume_growth]` in `master.toml`: with replication `000`, each growth creates 1 volume (default 7)                                                        |

> [!NOTE]
> The image entrypoint adds `-dir=/data` to `server` automatically, so mounting the volume at `/data` is all you need.

## S3 Configuration File

> [!NOTE]
>
> - `name` is the username
> - `accessKey` and `secretKey` can be set freely
> - `actions` are the specific permissions. See <https://github.com/seaweedfs/seaweedfs/wiki/Amazon-S3-API#static-configuration>

```json {filename="s3.json"}
{
  "identities": [
    {
      "name": "anonymous",
      "actions": ["Read"]
    },
    {
      "name": "admin",
      "credentials": [
        {
          "accessKey": "███",
          "secretKey": "██████"
        }
      ],
      "actions": ["Admin", "Read", "Write", "List", "Tagging"]
    },
    {
      "name": "casdoor",
      "credentials": [
        {
          "accessKey": "███",
          "secretKey": "██████"
        }
      ],
      "actions": ["Read:casdoor", "Write:casdoor", "List:casdoor", "Tagging:casdoor"]
    }
  ]
}
```

## Caddy Reverse Proxy

Supports both VirtualHost Style and Path Style simultaneously.

> [!WARNING]
> `-s3.domainName` above must be configured, otherwise Virtual Host Style mode will cause signature errors.

Caddy must join the `caddy` network and reaches S3 via the container name `seaweedfs`.

```caddyfile {filename="Caddyfile"}
*.mioyi.net {
	@s3 host s3.mioyi.net
	handle @s3 {
		reverse_proxy seaweedfs:8333
	}
}

# https://github.com/seaweedfs/seaweedfs/wiki/S3-Nginx-Proxy
# https://github.com/seaweedfs/seaweedfs/wiki/S3-API-FAQ#s3-authentication-fails-when-using-reverse-proxy
*.s3.mioyi.net {
	reverse_proxy seaweedfs:8333 {
		flush_interval -1

		# https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#defaults
		# https://caddyserver.com/docs/json/apps/http/#docs
		header_up X-Forwarded-Port {port}
		header_up -Connection
	}
}
```
