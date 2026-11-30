---
tags: ["后端"]
---

# SeaweedFS 最强攻略

> SeaweedFS官方Wiki写得很垃圾，因此研究了很多天才弄出解决方案

## Docker Compose 配置

用 `weed server` 在一个容器里同时启动 master、volume、filer、S3 和 WebDAV。比拆成 master/volume/filer/s3 四个容器省事得多，单机部署完全够用。

> [!WARNING]
> `volumeSizeLimitMB`不要设置得太大。默认一个collection（对应一个s3 bucket）至少会创建7个volume，一旦开启预分配，硬盘空间会被迅速占满。这里关闭了预分配，并通过`WEED_MASTER_VOLUME_GROWTH_COPY_1`把每次扩容的volume数量降到1个。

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

参数说明（参阅 [Production Setup](https://github.com/seaweedfs/seaweedfs/wiki/Production-Setup)）：

| 参数                                    | 说明                                                                                                                                                                                |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-ip=127.0.0.1`                         | 各组件之间互相通告的地址。所有组件都在同一个容器里，用回环地址即可                                                                                                                  |
| `-ip.bind=0.0.0.0`                      | 监听所有网卡，否则同一Docker网络里的其他容器访问不到                                                                                                                                |
| `-disableHttp=true`                     | 关闭master和filer的HTTP接口，只保留gRPC，S3和WebDAV不受影响                                                                                                                         |
| `-master.telemetry=false`               | 关闭遥测                                                                                                                                                                            |
| `-master.peers=none`                    | 单master模式，跳过选举等待，启动更快                                                                                                                                                |
| `-master.volumeSizeLimitMB=64`          | 单个volume的大小上限                                                                                                                                                                |
| `-master.volumePreallocate=false`       | 不预分配volume的磁盘空间                                                                                                                                                            |
| `-master.defaultReplication=000`        | 不做副本，单机只能这样。参阅 [Replication](https://github.com/seaweedfs/seaweedfs/wiki/Replication)                                                                                 |
| `-volume.max=0`                         | volume数量上限按“剩余磁盘空间 ÷ volume大小”自动计算，避免 [no free volumes left](https://github.com/seaweedfs/seaweedfs/wiki/S3-API-FAQ#can-not-upload-due-to-no-free-volumes-left) |
| `-volume.minFreeSpace=1GiB`             | 剩余磁盘空间低于1GiB时把所有volume设为只读，防止写满硬盘                                                                                                                            |
| `-s3`                                   | 启动S3网关，端口8333                                                                                                                                                                |
| `-s3.config`                            | S3静态身份配置文件，见下文                                                                                                                                                          |
| `-s3.port.iceberg=0` `-s3.port.lance=0` | 关闭用不到的Iceberg REST Catalog和Lance Namespace服务                                                                                                                               |
| `-s3.iam=false`                         | 关闭S3端口上内嵌的IAM API，权限完全由静态配置文件决定                                                                                                                               |
| `-s3.domainName`                        | 启用Virtual Host Style（`{bucket}.s3.mioyi.net`）                                                                                                                                   |
| `-s3.externalUrl`                       | 客户端实际访问的地址，反向代理后校验签名时优先使用                                                                                                                                  |
| `-s3.allowDeleteBucketNotEmpty=false`   | 禁止删除非空的bucket                                                                                                                                                                |
| `-webdav`                               | 启动WebDAV，端口7333。可以套一个OpenList（AList后继）作为前端管理文件                                                                                                               |
| `-webdav.cacheCapacityMB=0`             | 关闭WebDAV本地缓存                                                                                                                                                                  |
| `WEED_MASTER_VOLUME_GROWTH_COPY_1=1`    | 等价于`master.toml`中`[master.volume_growth]`的`copy_1 = 1`：副本策略为`000`时，每次扩容只创建1个volume（默认7个）                                                                  |

> [!NOTE]
> 镜像的entrypoint会为`server`自动加上`-dir=/data`，所以只需要把volume挂载到`/data`。

## S3配置文件

> [!NOTE]
>
> - `name`为用户名
> - `accessKey`、`secretKey`自由设置
> - `actions`为具体权限。参阅 <https://github.com/seaweedfs/seaweedfs/wiki/Amazon-S3-API#static-configuration>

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

## Caddy反向代理

同时支持VirtualHost Style和Path Style。

> [!WARNING]
> 上面一定要配置`-s3.domainName`，否则Virtual Host Style模式会签名错误

Caddy需要加入`caddy`网络，通过容器名`seaweedfs`访问S3。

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
