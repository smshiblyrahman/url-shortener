import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Url } from '../../urls/entities/url.entity';

@Entity('clicks')
export class Click {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'url_id' })
  @Index()
  urlId: string;

  @ManyToOne(() => Url, (url) => url.clicks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'url_id' })
  url: Url;

  @Column({ name: 'ip_address', length: 45, nullable: true })
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @Column({ nullable: true, length: 500 })
  referrer: string;

  @Column({ nullable: true, length: 100 })
  @Index()
  country: string;

  @Column({ nullable: true, length: 100 })
  city: string;

  @Column({ name: 'device_type', nullable: true, length: 50 })
  @Index()
  deviceType: string;

  @Column({ nullable: true, length: 100 })
  browser: string;

  @Column({ nullable: true, length: 100 })
  os: string;

  @CreateDateColumn({ name: 'clicked_at' })
  @Index()
  clickedAt: Date;
}
