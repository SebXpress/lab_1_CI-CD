import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';

@Injectable()
export class PersonaService {
  constructor(
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) {}

  async create(createPersonaDto: CreatePersonaDto) {
    const persona = this.personaRepository.create(createPersonaDto);
    try {
      return await this.personaRepository.save(persona);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async findAll() {
    return this.personaRepository.find({
      order: { apellidos: 'ASC', nombres: 'ASC', id_persona: 'ASC' },
    });
  }

  async findOne(id: string) {
    const persona = await this.personaRepository.findOneBy({ id_persona: id });
    if (!persona) {
      throw new NotFoundException('Persona no encontrada');
    }
    return persona;
  }

  async update(id: string, updatePersonaDto: UpdatePersonaDto) {
    const persona = await this.findOne(id);
    this.personaRepository.merge(persona, updatePersonaDto);
    try {
      return await this.personaRepository.save(persona);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async remove(id: string) {
    try {
      const result = await this.personaRepository.delete({ id_persona: id });
      if (!result.affected) {
        throw new NotFoundException('Persona no encontrada');
      }
      return { message: 'Persona eliminada correctamente' };
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  private handleDatabaseError(error: unknown): never {
    if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictException(
          'Ya existe una persona con esa identificacion',
        );
      }
      if (code === '23503') {
        throw new ConflictException('La persona tiene registros relacionados');
      }
    }
    throw error;
  }
}
