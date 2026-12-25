from datetime import date


def months_ending(last_day: date, count: int) -> list[date]:
    """The first day of each of the last `count` months, oldest first."""
    index = last_day.year * 12 + last_day.month - 1
    return [date(month // 12, month % 12 + 1, 1) for month in range(index - count + 1, index + 1)]
