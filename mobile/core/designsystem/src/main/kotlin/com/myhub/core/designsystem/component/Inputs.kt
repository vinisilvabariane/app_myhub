package com.myhub.core.designsystem.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneOffset

@Composable
fun FieldLabel(text: String, modifier: Modifier = Modifier) {
    Text(text, style = MaterialTheme.typography.labelMedium, color = HubColors.Muted, modifier = modifier.padding(bottom = 6.dp))
}

/** Campo de texto no estilo do app: fundo lavanda, sem borda. */
@Composable
fun InputField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    keyboardType: KeyboardType = KeyboardType.Text,
    multiline: Boolean = false,
    maxLength: Int = 4000,
) {
    Column(modifier.fillMaxWidth().padding(bottom = 14.dp)) {
        if (label.isNotEmpty()) FieldLabel(label)
        BasicTextField(
            value = value,
            onValueChange = { onValueChange(it.take(maxLength)) },
            singleLine = !multiline,
            minLines = if (multiline) 3 else 1,
            textStyle = MaterialTheme.typography.bodyLarge.copy(color = HubColors.Ink),
            cursorBrush = SolidColor(HubColors.Brand),
            keyboardOptions = KeyboardOptions(
                keyboardType = keyboardType,
                capitalization = if (keyboardType == KeyboardType.Text) KeyboardCapitalization.Sentences else KeyboardCapitalization.None,
                imeAction = if (multiline) ImeAction.Default else ImeAction.Next,
            ),
            decorationBox = { inner ->
                Box(Modifier.fillMaxWidth().heightIn(min = 50.dp).clip(HubShapes.Medium).background(HubColors.Sand).padding(horizontal = 14.dp, vertical = 14.dp)) {
                    if (value.isEmpty()) Text(placeholder, style = MaterialTheme.typography.bodyLarge, color = HubColors.Muted)
                    inner()
                }
            },
        )
    }
}

@Composable
fun SearchField(query: String, onQueryChange: (String) -> Unit, placeholder: String, modifier: Modifier = Modifier) {
    BasicTextField(
        value = query,
        onValueChange = onQueryChange,
        singleLine = true,
        textStyle = MaterialTheme.typography.bodyMedium.copy(color = HubColors.Ink),
        cursorBrush = SolidColor(HubColors.Brand),
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
        modifier = modifier,
        decorationBox = { inner ->
            Row(
                Modifier.fillMaxWidth().heightIn(min = 46.dp).clip(HubShapes.Medium).background(HubColors.Card).padding(horizontal = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Glyph(GlyphKind.SEARCH, tint = HubColors.Muted, size = 18.dp)
                Spacer(Modifier.width(10.dp))
                Box(Modifier.weight(1f)) {
                    if (query.isEmpty()) Text(placeholder, style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted)
                    inner()
                }
                if (query.isNotEmpty()) {
                    Box(Modifier.clip(HubShapes.Small).clickable(role = Role.Button) { onQueryChange("") }.padding(4.dp)) {
                        Glyph(GlyphKind.CLOSE, tint = HubColors.Muted, size = 16.dp)
                    }
                }
            }
        },
    )
}

/** Seleção única em pílulas (tipo, categoria, prioridade…). */
@Composable
fun <T> ChoiceChips(
    options: List<T>,
    selected: T?,
    label: (T) -> String,
    onSelect: (T) -> Unit,
    modifier: Modifier = Modifier,
    title: String = "",
    isSelected: (T) -> Boolean = { it == selected },
) {
    Column(modifier.fillMaxWidth().padding(bottom = 14.dp)) {
        if (title.isNotEmpty()) FieldLabel(title)
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            options.forEach { option ->
                val active = isSelected(option)
                Text(
                    label(option),
                    style = MaterialTheme.typography.labelMedium,
                    color = if (active) HubColors.OnBrand else HubColors.Ink,
                    modifier = Modifier
                        .clip(RoundedCornerShape(999.dp))
                        .background(if (active) HubColors.Brand else HubColors.Sand)
                        .selectable(selected = active, role = Role.RadioButton) { onSelect(option) }
                        .padding(horizontal = 14.dp, vertical = 9.dp),
                )
            }
        }
    }
}

@Composable
fun ToggleRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit, modifier: Modifier = Modifier, hint: String? = null) {
    Row(
        modifier.fillMaxWidth().clip(HubShapes.Medium).clickable(role = Role.Switch) { onChange(!checked) }.padding(vertical = 6.dp).padding(bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.titleSmall, color = HubColors.Ink)
            if (hint != null) Text(hint, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
        }
        Switch(
            checked = checked,
            onCheckedChange = onChange,
            colors = SwitchDefaults.colors(checkedTrackColor = HubColors.Brand, uncheckedTrackColor = HubColors.Sand, uncheckedBorderColor = HubColors.LineStrong),
        )
    }
}

/** Campo que abre um seletor (data, hora). */
@Composable
private fun PickerBox(label: String, text: String, onClick: () -> Unit, glyph: GlyphKind, modifier: Modifier, onClear: (() -> Unit)?) {
    Column(modifier.fillMaxWidth().padding(bottom = 14.dp)) {
        FieldLabel(label)
        Row(
            Modifier.fillMaxWidth().heightIn(min = 50.dp).clip(HubShapes.Medium).background(HubColors.Sand).clickable(role = Role.Button, onClick = onClick).padding(horizontal = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Glyph(glyph, tint = HubColors.Brand, size = 18.dp)
            Spacer(Modifier.width(10.dp))
            Text(text, style = MaterialTheme.typography.bodyLarge, color = HubColors.Ink, modifier = Modifier.weight(1f))
            if (onClear != null) {
                Box(Modifier.clip(HubShapes.Small).clickable(role = Role.Button, onClick = onClear).padding(6.dp)) {
                    Glyph(GlyphKind.CLOSE, tint = HubColors.Muted, size = 16.dp)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DateField(
    label: String,
    value: LocalDate?,
    onChange: (LocalDate?) -> Unit,
    modifier: Modifier = Modifier,
    clearable: Boolean = false,
    emptyText: String = "Escolher data",
) {
    var open by remember { mutableStateOf(false) }
    PickerBox(
        label = label,
        text = value?.let { HubFormat.longDate(it) } ?: emptyText,
        onClick = { open = true },
        glyph = GlyphKind.CALENDAR,
        modifier = modifier,
        onClear = if (clearable && value != null) ({ onChange(null) }) else null,
    )
    if (open) {
        // O DatePicker trabalha em milissegundos UTC: converte sem fuso para o dia não "voltar".
        val state = rememberDatePickerState(initialSelectedDateMillis = (value ?: LocalDate.now()).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli())
        DatePickerDialog(
            onDismissRequest = { open = false },
            confirmButton = {
                TextButton(onClick = {
                    state.selectedDateMillis?.let { onChange(Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate()) }
                    open = false
                }) { Text("OK", color = HubColors.Brand) }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Cancelar", color = HubColors.Muted) } },
        ) {
            DatePicker(state = state, showModeToggle = false)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TimeField(label: String, value: LocalTime?, onChange: (LocalTime?) -> Unit, modifier: Modifier = Modifier) {
    var open by remember { mutableStateOf(false) }
    PickerBox(
        label = label,
        text = value?.let { HubFormat.time(it) } ?: "Dia todo",
        onClick = { open = true },
        glyph = GlyphKind.CLOCK,
        modifier = modifier,
        onClear = if (value != null) ({ onChange(null) }) else null,
    )
    if (open) {
        val initial = value ?: LocalTime.of(9, 0)
        val state = rememberTimePickerState(initialHour = initial.hour, initialMinute = initial.minute, is24Hour = true)
        AlertDialog(
            onDismissRequest = { open = false },
            containerColor = HubColors.Card,
            confirmButton = {
                TextButton(onClick = { onChange(LocalTime.of(state.hour, state.minute)); open = false }) { Text("OK", color = HubColors.Brand) }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Cancelar", color = HubColors.Muted) } },
            text = { TimePicker(state = state) },
        )
    }
}
