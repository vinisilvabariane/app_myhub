package com.myhub.core.designsystem.theme

import com.myhub.core.designsystem.R
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object HubFonts {
    val Sans = FontFamily(
        Font(R.font.poppins_regular, FontWeight.Normal),
        Font(R.font.poppins_medium, FontWeight.Medium),
        Font(R.font.poppins_semibold, FontWeight.SemiBold),
        Font(R.font.poppins_bold, FontWeight.Bold),
    )
}

object HubTypography {
    private fun style(size: Int, line: Int, weight: FontWeight = FontWeight.Normal, spacing: Double = 0.0) =
        TextStyle(fontFamily = HubFonts.Sans, fontWeight = weight, fontSize = size.sp, lineHeight = line.sp, letterSpacing = spacing.sp)

    val typography = Typography(
        displayLarge = style(40, 46, FontWeight.Bold, -1.2),
        displayMedium = style(34, 40, FontWeight.Bold, -1.0),
        displaySmall = style(28, 34, FontWeight.Bold, -0.6),
        headlineMedium = style(24, 30, FontWeight.Bold, -0.4),
        headlineSmall = style(20, 26, FontWeight.Bold, -0.3),
        titleLarge = style(18, 24, FontWeight.SemiBold),
        titleMedium = style(15, 21, FontWeight.SemiBold),
        titleSmall = style(13, 18, FontWeight.SemiBold),
        bodyLarge = style(15, 22),
        bodyMedium = style(14, 20),
        bodySmall = style(12, 17),
        labelLarge = style(14, 18, FontWeight.SemiBold),
        labelMedium = style(12, 16, FontWeight.SemiBold),
        labelSmall = style(11, 14, FontWeight.SemiBold, 0.4),
    )
}

object HubShapes {
    val Small = RoundedCornerShape(12.dp)
    val Medium = RoundedCornerShape(16.dp)
    val Large = RoundedCornerShape(22.dp)
    val ExtraLarge = RoundedCornerShape(28.dp)
}

@Composable
fun HubTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HubColors.Scheme,
        typography = HubTypography.typography,
        shapes = Shapes(small = HubShapes.Small, medium = HubShapes.Medium, large = HubShapes.Large, extraLarge = HubShapes.ExtraLarge),
        content = content,
    )
}
