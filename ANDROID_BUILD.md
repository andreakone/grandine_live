# Build Android — Grandine Live
## Guida completa dalla repo al Play Store

---

## Prerequisiti

| Tool | Versione | Link |
|---|---|---|
| Node.js | 20+ | https://nodejs.org |
| npm | incluso con Node | — |
| JDK | 17 | https://adoptium.net |
| Android Studio | Hedgehog 2023.1.1+ | https://developer.android.com/studio |

Variabili d'ambiente necessarie:
```bash
# Mac/Linux — aggiungi a ~/.zshrc o ~/.bashrc
export ANDROID_HOME=$HOME/Library/Android/sdk          # Mac
export ANDROID_HOME=$HOME/Android/Sdk                  # Linux
export JAVA_HOME=/path/to/jdk-17
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

---

## 1. Setup iniziale

```bash
git clone https://github.com/andreakone/hail-watch-now.git grandine-live
cd grandine-live

# Copia e compila le variabili d'ambiente
cp .env.example .env
# Modifica .env con i tuoi valori reali

npm install
```

---

## 2. Aggiungi la piattaforma Android (solo la PRIMA volta)

```bash
npx cap add android
```

Questo crea la cartella `android/`. Non è inclusa nel repo (è nel .gitignore).

---

## 3. Build web + sync Capacitor

```bash
npm run build        # compila React → dist/
npx cap sync android # copia dist/ in android/app/src/main/assets/public/
```

Ogni volta che modifichi il codice React devi rifare questi due comandi.

---

## 4. Plugin nativo PlayBilling

Capacitor non ha un plugin ufficiale per Play Billing. Devi creare il plugin manualmente.

### 4a. Crea il file Kotlin

`android/app/src/main/java/it/grandinelive/app/PlayBillingPlugin.kt`:

```kotlin
package it.grandinelive.app

import com.android.billingclient.api.*
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.*

@CapacitorPlugin(name = "PlayBilling")
class PlayBillingPlugin : Plugin(), PurchasesUpdatedListener {

    private lateinit var billingClient: BillingClient
    private var pendingCall: PluginCall? = null

    override fun load() {
        billingClient = BillingClient.newBuilder(context)
            .setListener(this)
            .enablePendingPurchases()
            .build()
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: List<Purchase>?) {
        val call = pendingCall ?: return
        pendingCall = null
        if (result.responseCode == BillingClient.BillingResponseCode.OK && !purchases.isNullOrEmpty()) {
            val purchase = purchases.first()
            // Acknowledge
            val ackParams = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchase.purchaseToken)
                .build()
            billingClient.acknowledgePurchase(ackParams) {}
            val ret = JSObject().apply {
                put("purchaseToken", purchase.purchaseToken)
                put("orderId", purchase.orderId)
                put("productId", purchase.products.firstOrNull() ?: "pro_unlock")
            }
            call.resolve(ret)
        } else {
            call.reject("Purchase failed: ${result.debugMessage}", result.responseCode.toString())
        }
    }

    @PluginMethod
    fun purchase(call: PluginCall) {
        val productId = call.getString("productId") ?: return call.reject("missing productId")
        connectAndRun {
            val productList = listOf(
                QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(productId)
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build()
            )
            val params = QueryProductDetailsParams.newBuilder().setProductList(productList).build()
            billingClient.queryProductDetailsAsync(params) { billingResult, productDetailsList ->
                if (billingResult.responseCode != BillingClient.BillingResponseCode.OK || productDetailsList.isEmpty()) {
                    call.reject("Product not found: ${billingResult.debugMessage}")
                    return@queryProductDetailsAsync
                }
                val productDetails = productDetailsList.first()
                val productDetailsParamsList = listOf(
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(productDetails)
                        .build()
                )
                val billingFlowParams = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(productDetailsParamsList)
                    .build()
                pendingCall = call
                activity.runOnUiThread {
                    billingClient.launchBillingFlow(activity, billingFlowParams)
                }
            }
        }
    }

    @PluginMethod
    fun restore(call: PluginCall) {
        connectAndRun {
            billingClient.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build()
            ) { _, purchases ->
                val arr = JSArray()
                purchases.forEach { p ->
                    val obj = JSObject().apply {
                        put("purchaseToken", p.purchaseToken)
                        put("orderId", p.orderId)
                        put("productId", p.products.firstOrNull() ?: "")
                    }
                    arr.put(obj)
                }
                call.resolve(JSObject().put("purchases", arr))
            }
        }
    }

    private fun connectAndRun(block: () -> Unit) {
        if (billingClient.isReady) { block(); return }
        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) block()
            }
            override fun onBillingServiceDisconnected() {}
        })
    }
}
```

### 4b. Registra il plugin in MainActivity

`android/app/src/main/java/it/grandinelive/app/MainActivity.kt`:

```kotlin
package it.grandinelive.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(PlayBillingPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
```

### 4c. Aggiungi dipendenza Gradle

In `android/app/build.gradle`, nella sezione `dependencies`:

```gradle
implementation "com.android.billingclient:billing-ktx:7.1.1"
```

---

## 5. Configura AdMob

### 5a. Crea l'app su AdMob

1. Vai su https://admob.google.com
2. **App → Aggiungi app → Android → it.grandinelive.app**
3. Crea due unità pubblicitarie:
   - **Banner** (ADAPTIVE_BANNER) → copia ID `ca-app-pub-XXXXX/BANNER_ID`
   - **Interstitiale** → copia ID `ca-app-pub-XXXXX/INTERSTITIAL_ID`
4. Copia anche l'**App ID** (formato: `ca-app-pub-XXXXX~APPID`)

### 5b. AndroidManifest.xml

In `android/app/src/main/AndroidManifest.xml`, dentro `<application>`:

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-XXXXX~APPID"/>
```

### 5c. Aggiorna .env

```bash
VITE_ADMOB_BANNER_ID=ca-app-pub-XXXXX/BANNER_ID
VITE_ADMOB_INTERSTITIAL_ID=ca-app-pub-XXXXX/INTERSTITIAL_ID
```

Poi rifai `npm run build && npx cap sync android`.

---

## 6. Genera il Keystore (solo la PRIMA volta)

In Android Studio: **Build → Generate Signed App Bundle / APK → Android App Bundle → Create new**

| Campo | Valore consigliato |
|---|---|
| Key store path | `~/keystores/grandine-live.keystore` (FUORI dal repo!) |
| Password | minimo 8 caratteri — salva in un password manager |
| Key alias | `grandine` |
| Validity | 10000 giorni (≈27 anni) |
| First and last name | Il tuo nome |
| Country code | IT |

⚠️ **BACKUP OBBLIGATORIO**: senza questo file non puoi pubblicare aggiornamenti. Conservalo in 2 posti diversi (cloud sicuro + disco esterno).

---

## 7. Build AAB firmato

**Build → Generate Signed App Bundle → seleziona il keystore → release → Finish**

Output: `android/app/release/app-release.aab`

---

## 8. Google Play Console

1. Crea account sviluppatore (25$ una tantum): https://play.google.com/console
2. **Crea app → Android → it.grandinelive.app**
3. **Monetizzazione → Prodotti in-app**: crea `pro_unlock` a €2,99, stato: Attivo
4. Carica l'AAB in **Test interni** prima, poi **Produzione**

---

## 9. Aggiornamenti successivi

```bash
# 1. Modifica il codice
# 2. Rebuild
npm run build
npx cap sync android

# 3. In Android Studio: incrementa versionCode e versionName
#    android/app/build.gradle → defaultConfig { versionCode X, versionName "X.Y.Z" }

# 4. Generate Signed Bundle → carica su Play Console
```

---

## 10. Struttura finale progetto

```
grandine-live/
├── src/                    # Codice React (TypeScript)
│   ├── routes/             # Pagine (index, pro, auth, notifiche, impostazioni, privacy)
│   ├── components/         # RadarMap, ThemeToggle
│   ├── lib/                # hail-risk, ads, iap, theme, utils
│   └── integrations/       # supabase client
├── public/                 # Asset statici
├── android/                # Generato da Capacitor (NON committare)
├── dist/                   # Build output (NON committare)
├── capacitor.config.ts     # Config app nativa
├── vite.config.ts
├── package.json
└── .env                    # Variabili d'ambiente (NON committare)
```
