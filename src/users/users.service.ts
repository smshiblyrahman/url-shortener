import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { nanoid } from 'nanoid';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(email: string, name: string, password: string): Promise<User> {
    const existingUser = await this.usersRepository.findOne({ where: { email } });
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const user = this.usersRepository.create({
      email,
      name,
      password,
      apiKey: `sk_${nanoid(32)}`,
    });

    return this.usersRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByApiKey(apiKey: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { apiKey } });
  }

  async regenerateApiKey(userId: string): Promise<string> {
    const newApiKey = `sk_${nanoid(32)}`;
    await this.usersRepository.update(userId, { apiKey: newApiKey });
    return newApiKey;
  }
}
