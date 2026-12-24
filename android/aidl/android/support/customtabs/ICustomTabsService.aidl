package android.support.customtabs;
import android.os.Bundle;
import android.net.Uri;
import android.support.customtabs.ICustomTabsCallback;
interface ICustomTabsService {
    boolean warmup(long flags) = 1;
    boolean newSession(in ICustomTabsCallback callback) = 2;
    boolean validateRelationship(in ICustomTabsCallback callback, int relation, in Uri origin, in Bundle extras) = 8;
}
