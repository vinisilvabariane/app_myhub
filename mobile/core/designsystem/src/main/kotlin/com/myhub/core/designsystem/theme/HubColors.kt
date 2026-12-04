package com.myhub.core.designsystem.theme

import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color

/**
 * Identidade do My Hub: clara, violeta e em gradiente. Fundo lavanda, cartões brancos bem
 * arredondados e o violeta como marca nos botões, no cartão de saldo e nos destaques.
 */
object HubColors {
    val Paper = Color(0xFFF4F3FB)
    val Card = Color(0xFFFFFFFF)
    val Sand = Color(0xFFF0EEFB)
    val Warm = Color(0xFFEEE9FF)
    val WarmInk = Color(0xFF6D50E4)

    val Ink = Color(0xFF241C4E)
    val Muted = Color(0xFF8C89A9)
    val Line = Color(0x14241C4E)
    val LineStrong = Color(0x29241C4E)

    val Brand = Color(0xFF7857F2)
    val BrandDeep = Color(0xFF6C4CE0)
    val BrandSoft = Color(0xFFEDE8FF)
    val Mint = Color(0xFFB0A3FB)
    val OnBrand = Color(0xFFFFFFFF)

    val Green = Color(0xFF0E9F6E)
    val GreenSoft = Color(0xFFDFF6EE)
    val Coral = Color(0xFFE5484D)
    val CoralSoft = Color(0xFFFDE6EA)
    val Blue = Color(0xFF4571E6)
    val BlueSoft = Color(0xFFE6ECFC)

    val BrandGradient = Brush.linearGradient(listOf(Color(0xFF8B7BF6), Color(0xFF6C4CE0)))
    val HeroGradient = Brush.linearGradient(listOf(Color(0xFF8E7BF6), Color(0xFF6D50E4)))

    val Scheme = lightColorScheme(
        primary = Brand,
        onPrimary = OnBrand,
        primaryContainer = BrandSoft,
        onPrimaryContainer = WarmInk,
        secondary = Blue,
        onSecondary = OnBrand,
        secondaryContainer = Sand,
        onSecondaryContainer = Ink,
        tertiary = Green,
        onTertiary = OnBrand,
        background = Paper,
        onBackground = Ink,
        surface = Card,
        onSurface = Ink,
        surfaceVariant = Sand,
        onSurfaceVariant = Muted,
        surfaceContainer = Card,
        surfaceContainerHigh = Card,
        surfaceContainerHighest = Sand,
        surfaceContainerLow = Paper,
        surfaceContainerLowest = Card,
        surfaceTint = Color.Transparent,
        outline = LineStrong,
        outlineVariant = Line,
        error = Coral,
        onError = OnBrand,
    )
}
