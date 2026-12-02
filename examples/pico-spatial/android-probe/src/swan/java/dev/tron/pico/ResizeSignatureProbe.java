package dev.tron.pico;
import android.content.Context;
import com.pico.spatial.ui.platform.resize.SpatialContainerUtils;

final class ResizeSignatureProbe {
    static boolean request(Context context, int widthPx, int heightPx) {
        return SpatialContainerUtils.INSTANCE.resizeCurrentWindowContainer(context, widthPx, heightPx);
    }
}
