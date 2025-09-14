type CronTime = {
  second?: number[];
  minute?: number[];
  hour?: number[];
  dayOfMonth?: number[];
  month?: number[];
  dayOfWeek?: number[];
};

/**
 * Interface for a cron parser that can parse a cron expression and provide
 * the next and previous execution times.
 */
interface ICronParser {
  /**
   * Parse the cron expression and return a `CronTime` object.
   * @returns A `CronTime` object representing the parsed cron expression.
   */
  parse(): CronTime;

  /**
   * Get the next execution time based on the current time.
   * @returns A `Date` object representing the next execution time.
   */
  getNext(): Date;

  /**
   * Get the previous execution time based on the current time.
   * @returns A `Date` object representing the previous execution time.
   */
  getPrevious(): Date;
}

type unit =
  | 'seconds'
  | 'minutes'
  | 'hours'
  | 'dayOfMonth'
  | 'months'
  | 'dayOfWeek';

type day =
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday';

type EveryStrType<U extends unit = unit> = `@every_${string}_${U}`;
type AtHourStrType = `@at_${number}:${number}`;
type OnDayStrType<D extends day = day> = `@on_${D}`;
type BetweenStrType = `@between_${number}_${number}`;

type CronExprs =
  | '@every_second'
  | '@every_minute'
  | '@yearly'
  | '@annually'
  | '@monthly'
  | '@weekly'
  | '@daily'
  | '@hourly'
  | EveryStrType
  | AtHourStrType
  | OnDayStrType
  | BetweenStrType;

type CronStr = `${string} ${string} ${string} ${string} ${string} ${string}`;
type CronExpression = CronExprs | CronStr;

/**
 * A type that takes a string and returns a `CronExprs` type if the string starts with '@',
 * otherwise returns the input string.
 */
type CronExpressionType<T extends string> = T extends `@${infer U}`
  ? CronExprs
  : T;




export {
  type CronTime,
  type ICronParser,
  type CronExpression,
  type CronExpressionType,
  type EveryStrType,
  type AtHourStrType,
  type OnDayStrType,
  type BetweenStrType,
};
