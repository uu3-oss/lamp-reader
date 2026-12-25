#!/usr/bin/env python3
# 需要 Ubuntu 套件：android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange openjdk-17-jdk-headless zip
import os,shutil,subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def sh(c): subprocess.run(c,shell=True,check=True)
s=open('../windows/index.html').read()
s=s.replace("default-src 'none';","default-src 'none';connect-src 'self';").replace("zoom:100}","zoom:145}")
a=s.index("db('readonly',s=>s.get('root'))"); b=s.index('</script>')
s=s[:a]+open('tv.js').read()+s[b:]
shutil.rmtree('out',ignore_errors=True); os.makedirs('out/assets'); os.makedirs('out/obj')
open('out/assets/index.html','w').write(s)
J='/usr/lib/android-sdk/platforms/android-23/android.jar'
sh(f'javac -nowarn -source 7 -target 7 -encoding utf-8 -bootclasspath {J} -d out/obj src/tw/lampreader/Main.java')
sh('dalvik-exchange --dex --output=out/classes.dex out/obj')
sh(f'aapt package -f -M AndroidManifest.xml -S res -A out/assets -I {J} -F out/u.apk')
sh('cd out && zip -q u.apk classes.dex && zipalign -f -p 4 u.apk a.apk')
if not os.path.exists('release.jks'):
    sh('keytool -genkeypair -keystore release.jks -storepass android -keypass android -alias k -keyalg RSA -keysize 2048 -validity 10000 -dname CN=LampReader')
sh('apksigner sign --ks release.jks --ks-pass pass:android --out out/lamp-reader-tv.apk out/a.apk')
