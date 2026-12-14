package com.example.util

/**
 * Small, side-effect-free helpers for working with text values.
 */
final class StringHelper {

    private StringHelper() {
        // utility class; no instances
    }

    /**
     * Returns the input trimmed, or an empty string when the input is null.
     */
    static String safeTrim(String value) {
        return value == null ? '' : value.trim()
    }

    /**
     * Returns true when the value is null, empty, or only whitespace.
     */
    static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty()
    }

    /**
     * Converts a phrase such as "order service name" to "orderServiceName".
     */
    static String toCamelCase(String value) {
        if (isBlank(value)) {
            return ''
        }
        List<String> words = value.trim().split(/\s+/) as List<String>
        String first = words.head().toLowerCase()
        String rest = words.tail().collect { String word ->
            word.toLowerCase().capitalize()
        }.join('')
        return first + rest
    }

    /**
     * Shortens text to the given length and adds "..." when it was cut.
     */
    static String truncate(String value, int maxLength) {
        if (maxLength < 0) {
            throw new IllegalArgumentException('maxLength must not be negative')
        }
        String text = safeTrim(value)
        if (text.length() <= maxLength) {
            return text
        }
        return text.substring(0, maxLength) + '...'
    }
}
