# PopperzIn Android app

A small app that opens the PopperzIn website full screen. The page comes from the internet, so changes to the
website show in the app without a new APK. Pictures, fonts and the opening film are inside the APK.

- Website address used by the app: `HOME` in `src/in/popperz/app/MainActivity.java`.
- Build: push the source to the branch `apk-source`. GitHub Actions puts an **unsigned** APK on the branch `apk-build`.
- Sign it with the shop's own key, which is **not** in this repository, then save it as `site/download/popperzin.apk`:
  `java -jar apksigner.jar sign --ks popperzin.jks --out popperzin.apk popperzin-unsigned.apk`
- Every new version needs a higher `versionCode` in `AndroidManifest.xml` and the **same** key, or phones refuse the update.
