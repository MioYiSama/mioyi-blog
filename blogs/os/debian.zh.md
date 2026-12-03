---
tags: ["操作系统"]
---

# 用 Arch 的方式安装 Debian

## 前言

我用过一些Linux发行版，给我的感受是或多或少都有一些问题。Arch容易滚挂；Debian太毛坯；Ubuntu太臃肿；Fedora没有apt生态；别的发行版要么太冷门要么不适合桌面用户场景。有没有办法结合Arch的干净清爽+滚动更新和Debian的庞大生态+稳定？因此我打算用命令行的方式装Debian Testing来实现这点。

## 前置步骤

1. 下载 [`debian-live-testing-amd64-standard.iso`](https://cdimage.debian.org/cdimage/weekly-live-builds/amd64/iso-hybrid/) 镜像
2. 启动镜像后选择「Live System」
3. 运行命令

```bash
sudo su
# （可选）调大终端字体
setfont /usr/share/consolefonts/Lat15-TerminusBold32x16.psf.gz

# 连接无线网络（有线网络无需此步）
ip a # 查看无线网卡名称（下以wlan0为例）
sudo ip link set wlan0 up # 启用无线网卡
sudo iw dev wlan0 scan | grep SSID # 扫描周边网络（SSID为名称）
wpa_passphrase "你的Wi-Fi名称" "你的Wi-Fi密码" | sudo tee /tmp/wpa.conf # 生成配置文件
sudo wpa_supplicant -B -i wlan0 -c /tmp/wpa.conf # 连接
sudo dhcpcd wlan0 # 通过DHCP获取IP地址
ping -c 3 223.5.5.5 # 测试链接

apt update
# dosfstools提供mkfs.fat
apt install dosfstools debootstrap arch-install-scripts
```

## 分区 + bootstrap

```bash
# 分区成 512MB EFI + 若干G Linux Swap + 若干G Linux Filesystem
# 注：如果你是双系统玩家，已经有现成的引导分区了，可以不创建EFI分区，下面挂载时选择已有的引导分区
cfdisk /dev/nvme1n1

mkfs.ext4 /dev/nvme1n1p3 # 格式化（按实际情况填写）

mount /dev/nvme1n1p3 /mnt
mkdir -p /mnt/boot/efi
mount /dev/nvme1n1p1 /mnt/boot/efi # 选择引导分区
swapon /dev/nvme1n1p2

# 安装系统（类似于pacstrap）
# 注：minbase不包含debian-archive-keyring，需要额外安装
# 仓库可更换为 https://mirrors.cernet.edu.cn/api/apt/mirrorlist/debian
debootstrap \
    --variant=minbase \
    --components=main,contrib,non-free,non-free-firmware \
    --include=ca-certificates,debian-archive-keyring \
    testing \
    /mnt \
    https://deb.debian.org/debian

genfstab -U /mnt > /mnt/etc/fstab
arch-chroot /mnt
```

## 装包

```bash
apt modernize-sources
apt update
apt install \
  linux-image-amd64 \
  initramfs-tools \
  grub-efi-amd64 efibootmgr \ # Boot
  network-manager locales tzdata \ # 网络 地区 时区
  wpasupplicant firmware-iwlwifi \ # 可选：无线网络驱动
  sudo curl wget adduser kbd \ # nvidia-sleep.sh需要fgconsole和chvt（位于kbd内）
  intel-microcode firmware-linux # 微码 驱动
```

## 基本配置

```bash
# 注：把 mioyi-pc 换成你的主机名
echo mioyi-pc > /etc/hostname
cat > /etc/hosts <<'EOF'
127.0.0.1 localhost
127.0.1.1 mioyi-pc
::1       localhost ip6-localhost ip6-loopback
ff02::1   ip6-allnodes
ff02::2   ip6-allrouters
EOF

ln -sf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime
dpkg-reconfigure tzdata
dpkg-reconfigure locales
# 包含 en_US.UTF-8 UTF-8 + zh_CN.UTF-8 UTF-8
# 默认 en_US.UTF-8

passwd
adduser mioyi
usermod -aG sudo mioyi

systemctl enable NetworkManager

grub-install \
  --target=x86_64-efi \
  --efi-directory=/boot/efi \
  --bootloader-id=GRUB
update-grub
```

## KDE桌面 + NV显卡驱动

```bash
# 元包体积对比：kde-plasma-desktop < kde-standard < task-kde-desktop < kde-full
apt install kde-standard sddm
systemctl enable sddm
systemctl set-default graphical.target

# 快速排错
# apt install libglib2.0-bin gsettings-desktop-schemas # 软件修改不了网络代理
# apt install xdg-desktop-portal-kde # 软件读不到深色模式
# apt install kscreen kinfocenter # 系统设置没有显示器设置、关于

# 官方仓库的NV驱动过于老旧，需要使用NV官方仓库
wget https://developer.download.nvidia.com/compute/cuda/repos/debian13/x86_64/cuda-keyring_1.1-1_all.deb
apt install ./cuda-keyring_1.1-1_all.deb
apt update
apt install linux-headers-amd64 dkms nvidia-open mokutil
dkms status # 检查

# 注：下列步骤仅针对已开启Secure Boot的电脑
dkms generate_mok
mokutil --import /var/lib/dkms/mok.pub # 设置一个密码，后续要用
# 后面重启后会出现蓝色的 MOK Manager界面
# 选择Enroll MOK
# → Continue
# → Yes
# → 输入刚才设置的一次性密码
# → Reboot
```

## 收尾

```bash
update-initramfs -u -k all
update-grub # 保险起见
exit
swapoff /dev/nvme1n1p2
umount -R /mnt
reboot
```

## 重启后

```bash
# 安装Chrome
wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install ./google-chrome-stable_current_amd64.deb
```

## grub启动Windows

```bash
sudo nano /etc/default/grub # 确保GRUB_DISABLE_OS_PROBER=false
sudo os-prober # 若没有windows则进行下面的手动修改
blkid /dev/nvme0n1p1 # 获取UUID
sudo nano /etc/grub.d/40_custom # 见下面
sudo update-grub
```

```text
menuentry "Windows Boot Manager" {
    insmod part_msdos
    insmod fat
    insmod chain

    search --no-floppy --fs-uuid --set=root <UUID>
    chainloader /EFI/Microsoft/Boot/bootmgfw.efi
}
```
