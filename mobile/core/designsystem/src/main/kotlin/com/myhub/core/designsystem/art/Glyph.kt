package com.myhub.core.designsystem.art

import com.myhub.core.designsystem.theme.HubColors
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class GlyphKind {
    MENU, BACK, CLOSE, PLUS, CHECK, SEARCH, CHEVRON_LEFT, CHEVRON_RIGHT, ARROW_UP, ARROW_DOWN,
    HOME, WALLET, CALENDAR, TASKS, NOTE, GEAR, SHIELD, CHART, BELL, PIN, TRASH, REPEAT, SWAP,
    PLAY, UNDO, CLOCK, UPLOAD, DOWNLOAD, PHONE, INFO, ALERT,
}

/** Ícones de traço desenhados num grid 24×24, sem dependência de biblioteca de ícones. */
@Composable
fun Glyph(kind: GlyphKind, modifier: Modifier = Modifier, tint: Color = HubColors.Ink, size: Dp = 22.dp) {
    Canvas(modifier.size(size)) {
        scale(this.size.width / 24f, pivot = Offset.Zero) { draw(kind, tint) }
    }
}

private fun path(block: Path.() -> Unit) = Path().apply(block)

private fun DrawScope.draw(kind: GlyphKind, tint: Color) {
    val line = Stroke(2f, cap = StrokeCap.Round, join = StrokeJoin.Round)
    fun seg(x1: Float, y1: Float, x2: Float, y2: Float) =
        drawLine(tint, Offset(x1, y1), Offset(x2, y2), strokeWidth = 2f, cap = StrokeCap.Round)
    fun poly(vararg points: Float) = drawPath(
        path {
            moveTo(points[0], points[1])
            for (i in 2 until points.size step 2) lineTo(points[i], points[i + 1])
        },
        tint,
        style = line,
    )
    fun box(x: Float, y: Float, w: Float, h: Float, r: Float = 2.5f) =
        drawRoundRect(tint, Offset(x, y), Size(w, h), CornerRadius(r), style = line)

    when (kind) {
        GlyphKind.MENU -> listOf(7f, 12f, 17f).forEach { seg(4f, it, 20f, it) }
        GlyphKind.BACK, GlyphKind.CHEVRON_LEFT -> poly(15f, 5f, 8f, 12f, 15f, 19f)
        GlyphKind.CHEVRON_RIGHT -> poly(9f, 5f, 16f, 12f, 9f, 19f)
        GlyphKind.CLOSE -> { seg(6f, 6f, 18f, 18f); seg(18f, 6f, 6f, 18f) }
        GlyphKind.PLUS -> { seg(12f, 5f, 12f, 19f); seg(5f, 12f, 19f, 12f) }
        GlyphKind.CHECK -> drawPath(path { moveTo(5f, 12.5f); lineTo(10f, 17.5f); lineTo(19f, 7f) }, tint, style = Stroke(2.4f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        GlyphKind.SEARCH -> { drawCircle(tint, 6.5f, Offset(10.5f, 10.5f), style = line); seg(15.5f, 15.5f, 20f, 20f) }
        GlyphKind.ARROW_UP -> { seg(12f, 19f, 12f, 5f); poly(6f, 11f, 12f, 5f, 18f, 11f) }
        GlyphKind.ARROW_DOWN -> { seg(12f, 5f, 12f, 19f); poly(6f, 13f, 12f, 19f, 18f, 13f) }
        GlyphKind.HOME -> { poly(3.5f, 11f, 12f, 4f, 20.5f, 11f); poly(5.5f, 9.5f, 5.5f, 20f, 18.5f, 20f, 18.5f, 9.5f); poly(10f, 20f, 10f, 14f, 14f, 14f, 14f, 20f) }
        GlyphKind.WALLET -> { box(3f, 6f, 18f, 13f, 3f); poly(17f, 6f, 17f, 3.8f, 5f, 6f); drawCircle(tint, 1.3f, Offset(16.5f, 12.5f)) }
        GlyphKind.CALENDAR -> { box(3.5f, 5f, 17f, 15.5f); seg(3.5f, 10f, 20.5f, 10f); seg(8f, 3f, 8f, 7f); seg(16f, 3f, 16f, 7f) }
        GlyphKind.TASKS -> { drawCircle(tint, 8.5f, Offset(12f, 12f), style = line); poly(8f, 12.2f, 11f, 15f, 16.2f, 9.2f) }
        GlyphKind.NOTE -> { box(4f, 3.5f, 16f, 17f); seg(8f, 9f, 16f, 9f); seg(8f, 13f, 16f, 13f); seg(8f, 17f, 12.5f, 17f) }
        GlyphKind.GEAR -> {
            drawCircle(tint, 3f, Offset(12f, 12f), style = line)
            drawCircle(tint, 7.5f, Offset(12f, 12f), style = line)
            for (i in 0 until 8) {
                val angle = Math.toRadians(i * 45.0)
                val c = Math.cos(angle).toFloat()
                val s = Math.sin(angle).toFloat()
                seg(12f + 7.5f * c, 12f + 7.5f * s, 12f + 9.8f * c, 12f + 9.8f * s)
            }
        }
        GlyphKind.SHIELD -> { drawPath(path { moveTo(12f, 3f); lineTo(19.5f, 6f); lineTo(19.5f, 11.5f); cubicTo(19.5f, 16f, 16f, 19.5f, 12f, 21f); cubicTo(8f, 19.5f, 4.5f, 16f, 4.5f, 11.5f); lineTo(4.5f, 6f); close() }, tint, style = line); poly(8.8f, 12f, 11.2f, 14.4f, 15.5f, 9.8f) }
        GlyphKind.CHART -> { poly(3.5f, 17f, 9f, 11.5f, 13f, 15f, 20.5f, 7.5f); poly(15f, 7.5f, 20.5f, 7.5f, 20.5f, 13f) }
        GlyphKind.BELL -> { drawPath(path { moveTo(6f, 17f); lineTo(6f, 11f); cubicTo(6f, 7.5f, 8.5f, 5f, 12f, 5f); cubicTo(15.5f, 5f, 18f, 7.5f, 18f, 11f); lineTo(18f, 17f); lineTo(19.5f, 18.5f); lineTo(4.5f, 18.5f); close() }, tint, style = line); seg(10.5f, 21f, 13.5f, 21f); seg(12f, 3f, 12f, 5f) }
        GlyphKind.PIN -> { drawPath(path { moveTo(9f, 3.5f); lineTo(15f, 3.5f); lineTo(14f, 10f); lineTo(17.5f, 13.5f); lineTo(6.5f, 13.5f); lineTo(10f, 10f); close() }, tint, style = line); seg(12f, 13.5f, 12f, 20.5f) }
        GlyphKind.TRASH -> { seg(4f, 6.5f, 20f, 6.5f); poly(9f, 6.5f, 9.5f, 3.5f, 14.5f, 3.5f, 15f, 6.5f); poly(6f, 6.5f, 7f, 20.5f, 17f, 20.5f, 18f, 6.5f) }
        GlyphKind.REPEAT -> { poly(4f, 11f, 4f, 8f, 18f, 8f); poly(15f, 5f, 18f, 8f, 15f, 11f); poly(20f, 13f, 20f, 16f, 6f, 16f); poly(9f, 19f, 6f, 16f, 9f, 13f) }
        GlyphKind.SWAP -> { poly(8f, 20f, 8f, 4f); poly(4.5f, 7.5f, 8f, 4f, 11.5f, 7.5f); poly(16f, 4f, 16f, 20f); poly(12.5f, 16.5f, 16f, 20f, 19.5f, 16.5f) }
        GlyphKind.PLAY -> drawPath(path { moveTo(8f, 5f); lineTo(19f, 12f); lineTo(8f, 19f); close() }, tint, style = line)
        GlyphKind.UNDO -> { poly(9f, 5f, 4.5f, 9.5f, 9f, 14f); drawPath(path { moveTo(4.5f, 9.5f); lineTo(14f, 9.5f); cubicTo(17.5f, 9.5f, 20f, 12f, 20f, 15f); cubicTo(20f, 18f, 17.5f, 20f, 14.5f, 20f); lineTo(11f, 20f) }, tint, style = line) }
        GlyphKind.CLOCK -> { drawCircle(tint, 8.5f, Offset(12f, 12f), style = line); poly(12f, 7.5f, 12f, 12f, 15f, 14f) }
        GlyphKind.UPLOAD -> { seg(12f, 15f, 12f, 4f); poly(7.5f, 8.5f, 12f, 4f, 16.5f, 8.5f); poly(4.5f, 15f, 4.5f, 20f, 19.5f, 20f, 19.5f, 15f) }
        GlyphKind.DOWNLOAD -> { seg(12f, 4f, 12f, 15f); poly(7.5f, 10.5f, 12f, 15f, 16.5f, 10.5f); poly(4.5f, 15f, 4.5f, 20f, 19.5f, 20f, 19.5f, 15f) }
        GlyphKind.PHONE -> { box(6.5f, 2.5f, 11f, 19f, 3f); seg(10.5f, 18.5f, 13.5f, 18.5f) }
        GlyphKind.INFO -> { drawCircle(tint, 8.5f, Offset(12f, 12f), style = line); seg(12f, 11f, 12f, 16.5f); drawCircle(tint, 1.2f, Offset(12f, 7.8f)) }
        GlyphKind.ALERT -> { drawCircle(tint, 8.5f, Offset(12f, 12f), style = line); seg(12f, 7.5f, 12f, 13f); drawCircle(tint, 1.2f, Offset(12f, 16.3f)) }
    }
}
