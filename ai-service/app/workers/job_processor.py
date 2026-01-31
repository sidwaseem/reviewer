"""
Job Processor Worker - Periodic background task for job ingestion and matching.
"""

import asyncio
import logging
import signal
from datetime import datetime

from app.services.job_aggregator import job_aggregator

logger = logging.getLogger(__name__)

class JobProcessorWorker:
    """
    Background worker that periodically triggers job ingestion and matching.
    """
    
    def __init__(self, interval_seconds: int = 3600):
        self.interval = interval_seconds
        self.running = False
        self._stop_event = asyncio.Event()

    async def start(self):
        """Start the worker loop"""
        logger.info("Starting Job Processor Worker...")
        self.running = True
        
        # Initialize default sources if they don't exist
        await job_aggregator.initialize_default_sources()
        
        while not self._stop_event.is_set():
            try:
                start_time = datetime.utcnow()
                logger.info(f"Starting job ingestion cycle at {start_time}")
                
                ingested_count = await job_aggregator.ingest_jobs()
                
                end_time = datetime.utcnow()
                duration = (end_time - start_time).total_seconds()
                
                logger.info(
                    f"Completed job ingestion cycle. Ingested {ingested_count} jobs. "
                    f"Duration: {duration:.2f}s"
                )
                
            except Exception as e:
                logger.error(f"Error in Job Processor Worker: {e}", exc_info=True)
            
            # Wait for next interval or stop event
            try:
                await asyncio.wait_for(self._stop_event.wait(), timeout=self.interval)
            except asyncio.TimeoutError:
                # Normal interval timeout, continue loop
                pass

    def stop(self):
        """Stop the worker loop"""
        logger.info("Stopping Job Processor Worker...")
        self.running = False
        self._stop_event.set()

async def run_worker():
    """Main entry point for the worker"""
    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    worker = JobProcessorWorker(interval_seconds=3600)  # Hourly
    
    # Handle termination signals
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, worker.stop)
        
    await worker.start()

if __name__ == "__main__":
    asyncio.run(run_worker())
