package com.nukkad.printermodule;

import androidx.annotation.NonNull;

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * PrinterPackage — ReactPackage registration for the Nukkad printer NativeModule.
 *
 * Add this package to your ReactNativeHost's getPackages() list:
 *
 * <pre>
 * {@code
 * @Override
 * protected List<ReactPackage> getPackages() {
 *     return Arrays.asList(
 *         new MainReactPackage(),
 *         new PrinterPackage()        // <-- add this
 *     );
 * }
 * }
 * </pre>
 *
 * Or, if using auto-linking, ensure the package is declared in the
 * module's package.json under "codegenConfig" / "android.packageName".
 */
public class PrinterPackage implements ReactPackage {

    @NonNull
    @Override
    public List<NativeModule> createNativeModules(@NonNull ReactApplicationContext reactContext) {
        List<NativeModule> modules = new ArrayList<>();
        modules.add(new PrinterModule(reactContext));
        return modules;
    }

    @NonNull
    @Override
    public List<ViewManager> createViewManagers(@NonNull ReactApplicationContext reactContext) {
        // This package exposes no custom UI views
        return Collections.emptyList();
    }
}
