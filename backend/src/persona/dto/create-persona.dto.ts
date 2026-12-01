import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreatePersonaDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'nombres no puede contener solo espacios' })
  @MaxLength(100)
  nombres!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'apellidos no puede contener solo espacios' })
  @MaxLength(100)
  apellidos!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'identificacion no puede contener solo espacios' })
  @MaxLength(20)
  identificacion!: string;

  @IsEmail()
  @MaxLength(150)
  correo!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string | null;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  estado?: boolean;
}
