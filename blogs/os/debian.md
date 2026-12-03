---
tags: ["OS"]
---

# Installing Debian the Arch Way

## Preface

I've used a few Linux distros, and each of them has given me some degree of trouble. Arch breaks easily on rolling updates; Debian is too barebones; Ubuntu is too bloated; Fedora lacks the apt ecosystem; and the remaining distros are either too obscure or not suited for desktop use. Is there a way to combine Arch's cleanliness and rolling releases with Debian's massive ecosystem and stability? So I decided to install Debian Testing from the command line to achieve that.

## Preliminary Steps

1. Download the [`debian-live-testing-amd64-standard.iso`](https://cdimage.debian.org/cdimage/weekly-live-builds/amd64/iso-hybrid/) image
2. Boot the image and select Live System
3. Start typing commands

```bash
sudo su

# Enlarge the terminal font (optional)
setfont /usr/share/consolefonts/Lat15-TerminusBold32x16.psf.gz

# Connect to Wi-Fi (skip this step for a wired connection)
ip a # Find the wireless interface name (wlan0 in this example)
sudo ip link set wlan0 up # Enable the wireless interface
sudo iw dev wlan0 scan | grep SSID # Scan for nearby networks
wpa_passphrase "Your Wi-Fi name" "Your Wi-Fi password" | sudo tee /tmp/wpa.conf # Generate the configuration file
sudo wpa_supplicant -B -i wlan0 -c /tmp/wpa.conf # Connect
sudo dhcpcd wlan0 # Obtain an IP address via DHCP
ping -c 3 223.5.5.5 # Test the connection

apt update
# dosfstools provides mkfs.fat
apt install dosfstools debootstrap arch-install-scripts
```

## Partitioning + Bootstrap

```bash
# Partition into 512 MB EFI + a Linux swap partition + a Linux filesystem partition
# If dual-booting with an existing EFI partition, reuse it when mounting below
cfdisk /dev/nvme1n1

mkfs.ext4 /dev/nvme1n1p3 # Format the filesystem (adjust the device as needed)

mount /dev/nvme1n1p3 /mnt
mkdir -p /mnt/boot/efi
mount /dev/nvme1n1p1 /mnt/boot/efi # Select the boot partition
swapon /dev/nvme1n1p2

# Install the system (similar to pacstrap)
# Note: minbase does not include debian-archive-keyring, so it needs to be installed explicitly
# The repository can be replaced with https://mirrors.cernet.edu.cn/api/apt/mirrorlist/debian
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

## Installing Packages

```bash
apt modernize-sources
apt update
apt install \
  linux-image-amd64 \
  initramfs-tools \
  grub-efi-amd64 efibootmgr \ # Boot
  network-manager locales tzdata \ # Network, locale, timezone
  wpasupplicant firmware-iwlwifi \ # Optional: wireless networking drivers
  sudo curl wget adduser kbd \ # nvidia-sleep.sh needs fgconsole and chvt (in the kbd package)
  intel-microcode firmware-linux # Microcode and drivers
```

## Basic Configuration

```bash
# Replace mioyi-pc with your hostname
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
# Include en_US.UTF-8 UTF-8 + zh_CN.UTF-8 UTF-8
# Default: en_US.UTF-8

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

## KDE Desktop + NVIDIA Driver

```bash
# Meta-package size comparison: kde-plasma-desktop < kde-standard < task-kde-desktop < kde-full
apt install kde-standard sddm
systemctl enable sddm
systemctl set-default graphical.target

# Quick troubleshooting
# apt install libglib2.0-bin gsettings-desktop-schemas # Apps can't change the network proxy
# apt install xdg-desktop-portal-kde # Apps can't read dark mode
# apt install kscreen kinfocenter # No display settings or "About" page in System Settings

# The NVIDIA driver in the official repos is too old, so use NVIDIA's official repo
wget https://developer.download.nvidia.com/compute/cuda/repos/debian13/x86_64/cuda-keyring_1.1-1_all.deb
apt install ./cuda-keyring_1.1-1_all.deb
apt update
apt install linux-headers-amd64 dkms nvidia-open mokutil
dkms status # check

# The following steps are only for computers with Secure Boot enabled
dkms generate_mok
mokutil --import /var/lib/dkms/mok.pub # Set a password to use later
# After rebooting, a blue MOK Manager screen will appear
# Choose Enroll MOK
# → Continue
# → Yes
# → Enter the one-time password you just set
# → Reboot
```

## Finishing Up

```bash
update-initramfs -u -k all
update-grub # just to be safe
exit
swapoff /dev/nvme1n1p2
umount -R /mnt
reboot
```

## After Reboot

```bash
# Install Chrome
wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install ./google-chrome-stable_current_amd64.deb
```

## Booting Windows from GRUB

```bash
sudo nano /etc/default/grub # make sure GRUB_DISABLE_OS_PROBER=false
sudo os-prober # if Windows is not detected, do the manual tweak below
blkid /dev/nvme0n1p1 # get the UUID
sudo nano /etc/grub.d/40_custom # see below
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
