import {
  type AtHourStrType,
  type BetweenStrType,
  type CronExpression,
  type CronExpressionType,
  type CronTime,
  type EveryStrType,
  type ICronParser,
  type OnDayStrType,
} from "./types";

/**
 * A class that implements the `ICronParser` interface and provides methods to parse a cron expression
 * and get the next and previous execution times.
 */
class CronParser<T extends string> implements ICronParser {
  /**
   * Creates a new instance of the `CronParser` class.
   */
  constructor(private cron: CronExpressionType<T>) {}

  /**
   * A map of cron expression aliases to their corresponding cron expressions.
   */
  private readonly aliases: Map<CronExpression, string> = new Map([
    ["@every_second", "* * * * * *"],
    ["@every_minute", "0 * * * * *"],
    ["@yearly", "0 0 1 1 * *"],
    ["@annually", "0 0 1 1 * *"],
    ["@monthly", "0 0 1 * * *"],
    ["@weekly", "0 0 * * 0 *"],
    ["@daily", "0 0 * * * *"],
    ["@hourly", "0 * * * * *"],
  ]);

  /**
   * Parses a string in the format "@every_<value>_<unit>" and returns the corresponding cron expression.
   */
  private parseEveryStr(str: EveryStrType): string {
    if (typeof str !== "string") return "* * * * * *";
    const parts = str.split("_");
    if (parts.length < 3) return "* * * * * *";
    const [, value, unit] = parts;
    switch (unit) {
      case "seconds":
        return `*/${value} * * * * *`;
      case "minutes":
        return `0 */${value} * * * *`;
      case "hours":
        return `0 0 */${value} * * *`;
      case "dayOfMonth":
        return `0 0 0 */${value} * *`;
      case "months":
        // Run at midnight on the 1st day every N months
        return `0 0 0 1 */${value} *`;
      case "dayOfWeek":
        // Run at midnight on every Nth day-of-week (e.g., */2 => Sun, Tue, Thu, Sat)
        return `0 0 0 * * */${value}`;
      default:
        return "* * * * * *";
    }
  }

  /**
   * Parses a string in the format "@at_<time>" and returns the corresponding cron expression.
   */
  private parseAtHourStr(str: AtHourStrType): string {
    if (typeof str !== "string") return "* * * * * *";
    const parts = str.split("_");
    if (parts.length < 2) return "* * * * * *";
    const [, time] = parts;
    if (!time || typeof time !== "string" || !time.includes(":")) return "* * * * * *";
    const [hour, minute] = time.split(":");
    if (hour === undefined || minute === undefined) return "* * * * * *";
    return `0 ${minute} ${hour} * * *`;
  }

  /**
   * Parses a string in the format "@on_<day>_<unit>" and returns the corresponding cron expression.
   */
  private parseOnDayStr(str: OnDayStrType): string {
    if (typeof str !== "string") return "* * * * * *";
    const parts = str.split("_");
    if (parts.length < 3) return "* * * * * *";
    const [, day, _unit] = parts;
    const days = new Map([
      ["sunday", 0],
      ["monday", 1],
      ["tuesday", 2],
      ["wednesday", 3],
      ["thursday", 4],
      ["friday", 5],
      ["saturday", 6],
    ]);
    const dayNum = days.get(day);
    if (dayNum === undefined) return "* * * * * *";
    return `0 0 0 * * ${dayNum}`;
  }

  /**
   * Parses a string in the format "@between_<start>_<end>" and returns the corresponding cron expression.
   */
  private parseBetweenStr(str: BetweenStrType): string {
    if (typeof str !== "string") return "* * * * * *";
    const parts = str.split("_");
    if (parts.length < 3) return "* * * * * *";
    const [, start, end] = parts;
    if (!start || !end) return "* * * * * *";
    return `0 0 ${start}-${end} * * *`;
  }

  /**
   * Parses the input string and returns the corresponding cron expression.
   */
  private parseStr(str: string): CronExpressionType<T> {
    if (typeof str !== "string") return "" as CronExpressionType<T>;
    if (this.aliases.has(str as CronExpression)) {
      return (
        (this.aliases.get(str as CronExpression) as CronExpressionType<T>) ||
        ("" as CronExpressionType<T>)
      );
    }
    if (typeof str === "string" && str.indexOf("@every_") === 0) {
      return this.parseEveryStr(str as EveryStrType) as CronExpressionType<T>;
    }
    if (typeof str === "string" && str.indexOf("@at_") === 0) {
      return this.parseAtHourStr(str as AtHourStrType) as CronExpressionType<T>;
    }
    if (typeof str === "string" && str.indexOf("@on_") === 0) {
      return this.parseOnDayStr(str as OnDayStrType) as CronExpressionType<T>;
    }
    if (typeof str === "string" && str.indexOf("@between_") === 0) {
      return this.parseBetweenStr(
        str as BetweenStrType,
      ) as CronExpressionType<T>;
    }
    return str as CronExpressionType<T>;
  }

  /**
   * Parses the cron expression and returns a `CronTime` object representing the parsed cron expression.
   * @returns A `CronTime` object representing the parsed cron expression.
   */
  parse(): CronTime {
    this.cron = this.parseStr(this.cron);
    if (typeof this.cron !== "string") {
      throw new Error("Invalid cron expression: not a string");
    }
    const parts = this.cron.split(" ");
    if (parts.length !== 6) {
      throw new Error("Invalid cron expression: must have 6 fields");
    }
    const [second, minute, hour, dayOfMonth, month, dayOfWeek] = parts;
    return {
      second: this.parseCronTime(second, 0, 59),
      minute: this.parseCronTime(minute, 0, 59),
      hour: this.parseCronTime(hour, 0, 23),
      dayOfMonth: this.parseCronTime(dayOfMonth, 1, 31),
      month: this.parseCronTime(month, 1, 12),
      dayOfWeek: this.parseCronTime(dayOfWeek, 0, 6),
    };
  }

  /**
   * Gets the next execution time based on the current time.
   * @returns A `Date` object representing the next execution time.
   */
  getNext(): Date {
    const cronTime = this.parse();
    const now = new Date();
    let next = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
    );
    next.setMilliseconds(0);
    next.setSeconds(next.getSeconds() + 1);

    // Prevent infinite loop in case of invalid cronTime
    let safety = 0;
    while (!this.checkCronTime(cronTime, next)) {
      next.setSeconds(next.getSeconds() + 1);
      if (++safety > 100000) throw new Error("Infinite loop detected in getNext()");
    }

    return next;
  }

  /**
   * Gets the previous execution time based on the current time.
   * @returns A `Date` object representing the previous execution time.
   */
  getPrevious(): Date {
    const cronTime = this.parse();
    const now = new Date();
    let previous = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
    );
    previous.setMilliseconds(0);
    previous.setSeconds(previous.getSeconds() - 1);

    // Prevent infinite loop in case of invalid cronTime
    let safety = 0;
    while (!this.checkCronTime(cronTime, previous)) {
      previous.setSeconds(previous.getSeconds() - 1);
      if (++safety > 100000) throw new Error("Infinite loop detected in getPrevious()");
    }

    return previous;
  }

  /**
   * Parses a cron time string and returns an array of numbers representing the valid values for that field.
   */
  private parseCronTime(cronTime: string, min: number, max: number): number[] {
    const result: number[] = [];
    if (typeof cronTime !== "string" || cronTime.length === 0) return result;
    switch (true) {
      case cronTime === "*":
        for (let i = min; i <= max; i++) {
          result.push(i);
        }
        break;
      case typeof cronTime === "string" && cronTime.indexOf("-") !== -1: {
        const [start, end] = cronTime.split("-");
        const step = this.getStep(cronTime);
        const startNum = parseInt(start);
        const endNum = parseInt(end);
        if (isNaN(startNum) || isNaN(endNum)) break;
        for (let i = startNum; i <= endNum; i += step) {
          result.push(i);
        }
        break;
      }
      case typeof cronTime === "string" && cronTime.indexOf("/") !== -1: {
        const [value, step] = cronTime.split("/");
        const start = value === "*" ? min : parseInt(value);
        const stepNum = parseInt(step);
        if (isNaN(start) || isNaN(stepNum)) break;
        for (let i = start; i <= max; i += stepNum) {
          result.push(i);
        }
        break;
      }
      case typeof cronTime === "string" && cronTime.indexOf(",") !== -1: {
        const times = cronTime.split(",");
        for (let i = 0; i < times.length; i++) {
          const num = parseInt(times[i]);
          if (!isNaN(num)) result.push(num);
        }
        break;
      }
      default:
        const num = parseInt(cronTime);
        if (!isNaN(num)) result.push(num);
        break;
    }
    return result;
  }

  /**
   * Gets the step value for a cron time string.
   */
  private getStep(cronTime: string): number {
    if (typeof cronTime !== "string") return 1;
    const parts = cronTime.split("/");
    if (parts.length < 2) return 1;
    const step = parseInt(parts[1]);
    return isNaN(step) ? 1 : step;
  }

  /**
   * Checks if the given date matches the cron time.
   */
  private checkCronTime(cronTime: CronTime, date: Date): boolean {
    if (
      !cronTime ||
      !date ||
      !cronTime.second ||
      !cronTime.minute ||
      !cronTime.hour ||
      !cronTime.dayOfMonth ||
      !cronTime.month ||
      !cronTime.dayOfWeek
    ) {
      return false;
    }
    if (!Array.isArray(cronTime.second) || !cronTime.second.includes(date.getSeconds())) {
      return false;
    }
    if (!Array.isArray(cronTime.minute) || !cronTime.minute.includes(date.getMinutes())) {
      return false;
    }
    if (!Array.isArray(cronTime.hour) || !cronTime.hour.includes(date.getHours())) {
      return false;
    }
    if (!Array.isArray(cronTime.dayOfMonth) || !cronTime.dayOfMonth.includes(date.getDate())) {
      return false;
    }
    if (!Array.isArray(cronTime.month) || !cronTime.month.includes(date.getMonth() + 1)) {
      return false;
    }
    if (!Array.isArray(cronTime.dayOfWeek) || !cronTime.dayOfWeek.includes(date.getDay())) {
      return false;
    }
    return true;
  }
}

export default CronParser;
